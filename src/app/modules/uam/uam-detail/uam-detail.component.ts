import
{
   ChangeDetectorRef,
   Component,
   OnDestroy,
   OnInit,
   ViewEncapsulation,
} from "@angular/core";
import { UntypedFormArray, UntypedFormBuilder, UntypedFormGroup, Validators } from "@angular/forms";
import { MatSnackBar } from "@angular/material/snack-bar";
import { ActivatedRoute, Router } from "@angular/router";
import { combineLatest, Observable, Subject, of, throwError } from "rxjs";
import { finalize, take, takeUntil } from "rxjs/operators";
import { BranchService } from "src/app/core/branch/branch.service";
import { IBranch } from "src/app/core/branch/branch.types";
import { AuthService } from "src/app/core/auth/auth.service";
import { PermissionService } from "src/app/core/auth/permission.service";
import { AccessType, ModuleTypes } from "src/app/core/auth/permission.types";
import { DepartmentService } from "src/app/core/department/department.service";
import { IDepartment } from "src/app/core/department/department.types";
import { UamService } from "src/app/core/uam/uam.service";
import
{
   AccessRightsUAM,
   GrantRevokeUAM,
   IUAM,
   IUAMTransaction,
   RequestTypeActionUAM,
   TypeOfAccessRequiredUAM,
   TypeOfUserUAM,
   UserSystemDataUAM,
} from "src/app/core/uam/uam.types";
import { UserService } from "src/app/core/user/user.service";
import { IUser } from "src/app/core/user/user.types";
import { OwStep, OwTimelineItem, StepState } from "src/app/modules/shared/ui/recipes.components";
import { personName, statusLabel } from "src/app/modules/shared/ui/status";
import { OwnureConfirmationService } from "src/app/custom/confirmation/confirmation.service";

interface UamWorkflowStepDef
{
   label: string;
   match: string[];
}

interface NetworkServiceRow
{
   key: string;
   label: string;
}

@Component({
   selector: "app-uam-detail",
   templateUrl: "./uam-detail.component.html",
   styleUrls: ["./uam-detail.component.scss"],
   encapsulation: ViewEncapsulation.None,
})
export class UamDetailComponent implements OnInit, OnDestroy
{
   private _unsubscribeAll: Subject<void> = new Subject<void>();

   readonly requestTypes = RequestTypeActionUAM;
   TypeOfAccessRequiredUAM = TypeOfAccessRequiredUAM;
   typeOfUser = TypeOfUserUAM;
   accessRight = AccessRightsUAM;
   grantRevoke = GrantRevokeUAM;
   userSystemData = UserSystemDataUAM;

   readonly networkServiceRows: NetworkServiceRow[] = [
      { key: "emailAccess", label: "Email access" },
      { key: "serverAccess", label: "Server access" },
      { key: "sharedDrive/folderAccess", label: "Shared drive / folder access" },
      { key: "APCERNetworkVPNAccess", label: "APCER network VPN access" },
      { key: "others", label: "Others (mobile, guest Wi-Fi, etc.)" },
   ];

   readonly workflowStepDefs: UamWorkflowStepDef[] = [
      { label: "Created", match: ["Created"] },
      { label: "UAM number", match: ["UAMNumberCreated"] },
      { label: "Line manager", match: ["AssignedToLineManager", "ApprovedByLineManager"] },
      { label: "IT", match: ["AssignedToITAfterApprovalOfLineManager"] },
      { label: "Closed", match: ["Closed", "Rejected"] },
   ];

   requestType: RequestTypeActionUAM = RequestTypeActionUAM.Create;
   noOfUser: "single" | "multiple" = "single";

   users$: Observable<IUser[]> = new Observable<IUser[]>();
   branchs$: Observable<IBranch[]> = new Observable<IBranch[]>();
   departments$: Observable<IDepartment[]> = new Observable<IDepartment[]>();

   selectedUAM: IUAM | null = null;
   currentUser: IUser | null = null;
   uamForm: UntypedFormGroup;
   isCreateMode = false;
   workflowBusy = false;
   assignNumberInput = "";
   workflowNote = "";
   pendingWorkflow: "close" | "reject" | null = null;

   canAssignNumber$ = of(false);
   canApprove$ = of(false);
   canCloseOrReject$ = of(false);
   canSaveForm$: Observable<boolean> = of(false);

   constructor(
      private _userService: UserService,
      private _branchService: BranchService,
      private _departmentService: DepartmentService,
      private _uamService: UamService,
      private _formBuilder: UntypedFormBuilder,
      private _snackBar: MatSnackBar,
      private _router: Router,
      private _activatedRoute: ActivatedRoute,
      private _changeDetectorRef: ChangeDetectorRef,
      private _authService: AuthService,
      private _permissionService: PermissionService,
      private _confirmation: OwnureConfirmationService
   ) { }

   ngOnInit(): void
   {
      this.isCreateMode = this._activatedRoute.snapshot.routeConfig?.path === "create";
      this.branchs$ = this._branchService.branchs$;
      this.users$ = this._userService.users$;
      this.departments$ = this._departmentService.departments$;

      this.uamForm = this._formBuilder.group({
         uamNo: [""],
         priority: ["low"],
         uamType: ["windows"],
         requestTypeAction: [RequestTypeActionUAM.Create, [Validators.required]],
         windows: this._formBuilder.group({
            userInformation: this.createUserInformationForm(),
            accessToShareDrives: this._formBuilder.array([]),
            userSystemDataAndEmailIdTreatment: this.createUserSystemDataAndEmailIdTreatment(),
            uamApprovals: this.createUAMApprovals(),
            forITDepartmentUseOnly: this.createITDepartmentUseOnly(),
         }),
      });

      this.bindConditionalValidators();

      this._userService.user$.pipe(takeUntil(this._unsubscribeAll)).subscribe((user) =>
      {
         this.currentUser = user;
         this.refreshWorkflowGates();
      });

      this._uamService.uam$.pipe(takeUntil(this._unsubscribeAll)).subscribe(
         (val) =>
         {
            if (val)
            {
               this.selectedUAM = val;
               this.patchUamForm(val);
               this.refreshWorkflowGates();
               this._changeDetectorRef.markForCheck();
            }
         },
         (err) => throwError(err)
      );

      if (this.isCreateMode)
      {
         this._permissionService.checkCurrentUserPermission(ModuleTypes.UAM)
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((access) => this.applyFormEditAccess(true, access));
      }
   }

   ngOnDestroy(): void
   {
      this._unsubscribeAll.next();
      this._unsubscribeAll.complete();
   }

   get workflowSteps(): OwStep[]
   {
      return this.buildWorkflowSteps(this.selectedUAM);
   }

   get timelineItems(): OwTimelineItem[]
   {
      const txs = [...(this.selectedUAM?.transaction || [])].reverse();
      return txs.map((tx) => this.mapTransactionToTimeline(tx));
   }

   get isFormDisabled(): boolean
   {
      return this.uamForm.disabled;
   }

   get subjectEmployeeLabel(): string
   {
      const info = this.selectedUAM?.windows?.userInformation || this.selectedUAM?.userInformation;
      const user = info?.users?.[0];
      if (!user) return "";
      return personName(user) || user.email || "";
   }

   bindConditionalValidators(): void
   {
      this.uamForm.get("windows.userSystemDataAndEmailIdTreatment.userSystemData").valueChanges
         .pipe(takeUntil(this._unsubscribeAll))
         .subscribe((value: UserSystemDataUAM) => this.toggleSystemDataValidators(value));

      this.uamForm.get("windows.userInformation.typeOfAccessRequired").valueChanges
         .pipe(takeUntil(this._unsubscribeAll))
         .subscribe((value: TypeOfAccessRequiredUAM) =>
         {
            const ctrl = this.uamForm.get("windows.userInformation.ifTemporaryDateForDeactivation");
            if (value === TypeOfAccessRequiredUAM.permanent) ctrl.clearValidators();
            else ctrl.setValidators([Validators.required]);
            ctrl.updateValueAndValidity({ emitEvent: false });
         });
   }

   toggleSystemDataValidators(value: UserSystemDataUAM): void
   {
      const base = this.uamForm.get("windows.userSystemDataAndEmailIdTreatment");
      const fields = [
         "dataHandOverTo",
         "endUserConfirmationOnReceiptOfData",
         "emailMailboxTransferredTo",
         "endUserConfirmationOnActivationOfMailbox",
         "emailIdForwardedTo",
         "dateTillEmailIdToRemainActive",
         "endUserConfirmatinoOnEmailForwarding",
      ];
      fields.forEach((field) =>
      {
         const control = base.get(field);
         if (value === UserSystemDataUAM.NotRequired) control.clearValidators();
         else control.setValidators([Validators.required]);
         control.updateValueAndValidity({ emitEvent: false });
      });
   }

   patchUamForm(val: IUAM): void
   {
      const patch: Record<string, unknown> = { ...val, uamNo: val.uamNumber || val.uamNo || "" };
      this.requestType = val.requestTypeAction || RequestTypeActionUAM.Create;
      const users = val.windows?.userInformation?.users || val.userInformation?.users;
      this.noOfUser = users && users.length > 1 ? "multiple" : "single";
      this.assignNumberInput = val.uamNumber || val.uamNo || "";
      this.uamForm.patchValue(patch);
      this.refreshWorkflowGates();
   }

   refreshWorkflowGates(): void
   {
      const uam = this.selectedUAM;
      const status = uam?.status || "Created";
      const assignee = this.isCurrentAssignee();

      combineLatest([
         this._authService.hasPermission("UAMNoCreate"),
         this._permissionService.checkCurrentUserPermission(ModuleTypes.UAM),
         this._authService.checkRole("level1"),
      ])
         .pipe(take(1))
         .subscribe(([canAssignPerm, access, isL1]) =>
         {
            const canUpdate = access === AccessType.ReadWrite || access === AccessType.FullAccess;
            const actorOk = isL1 || assignee;
            const terminal = status === "Closed" || status === "Rejected";

            this.canAssignNumber$ = of(
               canAssignPerm && status === "Created" && !uam?.uamNumber && !uam?.uamNo
            );
            this.canApprove$ = of(canUpdate && actorOk && status === "AssignedToLineManager");
            this.canCloseOrReject$ = of(canUpdate && actorOk && !terminal);

            if (!this.isCreateMode && uam)
            {
               this.applyFormEditAccess(false, access);
            }

            this._changeDetectorRef.markForCheck();
         });
   }

   applyFormEditAccess(create: boolean, access: AccessType): void
   {
      if (create)
      {
         const allowed = access === AccessType.ReadWrite || access === AccessType.FullAccess;
         if (allowed) this.uamForm.enable();
         else this.uamForm.disable();
         this.canSaveForm$ = of(allowed);
         return;
      }

      if (!this.selectedUAM)
      {
         this.uamForm.disable();
         return;
      }

      const blocked = ["Closed", "Rejected", "AssignedToITAfterApprovalOfLineManager"];
      if (blocked.includes(this.selectedUAM.status || ""))
      {
         this.uamForm.disable();
         this.canSaveForm$ = of(false);
         return;
      }

      const canWrite = access === AccessType.ReadWrite || access === AccessType.FullAccess;
      const creatorId = this.resolveId(this.selectedUAM?.createdBy);
      const isCreator = this.currentUser && creatorId === this.currentUser._id;

      this._authService.checkRole("level1").pipe(take(1)).subscribe((isL1) =>
      {
         const allowed = canWrite && (isL1 || isCreator);
         if (allowed) this.uamForm.enable();
         else this.uamForm.disable();
         this.canSaveForm$ = of(!!allowed);
         this._changeDetectorRef.markForCheck();
      });
   }

   isCurrentAssignee(): boolean
   {
      const assignedId = this.resolveId(this.selectedUAM?.assignedTo);
      return !!assignedId && !!this.currentUser?._id && assignedId === this.currentUser._id;
   }

   resolveId(ref?: string | IUser | null): string
   {
      if (!ref) return "";
      if (typeof ref === "object") return ref._id || "";
      return String(ref);
   }

   buildWorkflowSteps(uam: IUAM | null): OwStep[]
   {
      const status = uam?.status || (this.isCreateMode ? "" : "Created");
      const txs = uam?.transaction || [];
      const isRejected = status === "Rejected";
      let currentIdx = this.workflowStepDefs.findIndex((step) => step.match.includes(status));
      if (currentIdx < 0 && this.isCreateMode) currentIdx = 0;
      if (currentIdx < 0) currentIdx = 0;

      return this.workflowStepDefs.map((def, index) =>
      {
         const tx = this.findLatestTransaction(def.match, txs);
         let state: StepState = "future";
         if (isRejected)
         {
            if (index === this.workflowStepDefs.length - 1) state = "rejected";
            else if (index < currentIdx) state = "done";
         }
         else if (index < currentIdx) state = "done";
         else if (index === currentIdx) state = "current";

         const label =
            index === this.workflowStepDefs.length - 1 && isRejected ? "Rejected" : def.label;

         return {
            label,
            state,
            meta: tx?.createdAt ? undefined : undefined,
            meta2: tx ? personName(tx.user) : undefined,
         };
      }).map((step, index) =>
      {
         const def = this.workflowStepDefs[index];
         const tx = this.findLatestTransaction(def.match, uam?.transaction || []);
         return {
            ...step,
            meta: tx?.createdAt ? this.formatStepDate(tx.createdAt) : undefined,
         };
      });
   }

   findLatestTransaction(actions: string[], txs: IUAMTransaction[]): IUAMTransaction | undefined
   {
      for (let i = txs.length - 1; i >= 0; i--)
      {
         if (actions.includes(txs[i].action || "")) return txs[i];
      }
      return undefined;
   }

   formatStepDate(value: string): string
   {
      try
      {
         return new Intl.DateTimeFormat("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
         }).format(new Date(value));
      }
      catch
      {
         return "";
      }
   }

   mapTransactionToTimeline(tx: IUAMTransaction): OwTimelineItem
   {
      const action = tx.action || "";
      let kind: OwTimelineItem["kind"] = "neutral";
      if (action === "Rejected") kind = "retired";
      else if (action === "Closed") kind = "neutral";
      else if (action.includes("IT") || action.includes("Manager")) kind = "assigned";
      else if (action === "Created") kind = "pool";

      const pieces = [personName(tx.user), tx.note].filter(Boolean);
      return {
         kind,
         title: statusLabel("uam", action),
         caption: pieces.join(" · ") || undefined,
         meta: tx.createdAt ? this.formatStepDate(tx.createdAt) : undefined,
      };
   }

   networkServiceEnabled(key: string): boolean
   {
      const group = this.uamForm.get("windows.userInformation.networkServicesToBeGrantedRevoked");
      return !!group?.get(key)?.value;
   }

   assignNumber(): void
   {
      if (!this.selectedUAM?._id || !this.assignNumberInput?.trim()) return;
      this.workflowBusy = true;
      this._uamService.assignUamNumber(this.selectedUAM._id, this.assignNumberInput.trim())
         .pipe(finalize(() =>
         {
            this.workflowBusy = false;
            this._changeDetectorRef.markForCheck();
         }))
         .subscribe(
            () => this.openSnackBar("Success", "UAM number assigned"),
            (err) => this.openSnackBar("Error", err?.error?.message || err?.message || "Could not assign number")
         );
   }

   approveLineManager(): void
   {
      if (!this.selectedUAM?._id) return;
      const ref = this._confirmation.open({
         title: "Approve request",
         message: "Send this access request to IT for execution?",
         icon: { show: true, name: "lucide:user-check", color: "info" },
         actions: { confirm: { label: "Approve", color: "primary" } },
      });
      ref.afterClosed().subscribe((result) =>
      {
         if (result !== "confirmed") return;
         this.workflowBusy = true;
         this._uamService.approveByLineManager(this.selectedUAM._id)
            .pipe(finalize(() =>
            {
               this.workflowBusy = false;
               this._changeDetectorRef.markForCheck();
            }))
            .subscribe(
               () => this.openSnackBar("Success", "Approved by line manager"),
               (err) => this.openSnackBar("Error", err?.error?.message || err?.message || "Could not approve")
            );
      });
   }

   beginClose(): void
   {
      this.pendingWorkflow = "close";
      this.workflowNote = "";
   }

   beginReject(): void
   {
      this.pendingWorkflow = "reject";
      this.workflowNote = "";
   }

   cancelWorkflowNote(): void
   {
      this.pendingWorkflow = null;
      this.workflowNote = "";
   }

   confirmClose(): void
   {
      if (!this.selectedUAM?._id) return;
      this.workflowBusy = true;
      this._uamService.closeUam(this.selectedUAM._id, this.workflowNote?.trim() || undefined)
         .pipe(finalize(() =>
         {
            this.workflowBusy = false;
            this.pendingWorkflow = null;
            this._changeDetectorRef.markForCheck();
         }))
         .subscribe(
            () => this.openSnackBar("Success", "Request closed"),
            (err) => this.openSnackBar("Error", err?.error?.message || err?.message || "Could not close")
         );
   }

   confirmReject(): void
   {
      if (!this.selectedUAM?._id) return;
      this.workflowBusy = true;
      this._uamService.rejectUam(this.selectedUAM._id, this.workflowNote?.trim() || undefined)
         .pipe(finalize(() =>
         {
            this.workflowBusy = false;
            this.pendingWorkflow = null;
            this._changeDetectorRef.markForCheck();
         }))
         .subscribe(
            () => this.openSnackBar("Success", "Request rejected"),
            (err) => this.openSnackBar("Error", err?.error?.message || err?.message || "Could not reject")
         );
   }

   saveRequest(): void
   {
      this.uamForm.markAllAsTouched();
      if (this.uamForm.invalid) return;

      const obj = { ...this.uamForm.value };
      obj.requestTypeAction = this.requestType;
      const manager = obj.windows?.userInformation?.reportingManager;
      if (manager && typeof manager === "object")
      {
         obj.windows.userInformation.reportingManager = manager._id;
      }

      this.workflowBusy = true;
      const req$ = this.isCreateMode
         ? this._uamService.createUAM(obj)
         : this._uamService.updateAsset(this.selectedUAM._id, obj);

      req$.pipe(finalize(() =>
      {
         this.workflowBusy = false;
         this._changeDetectorRef.markForCheck();
      })).subscribe(
         () =>
         {
            this.openSnackBar("Success", this.isCreateMode ? "Request created" : "Request updated");
            this._router.navigate(this.isCreateMode ? ["../"] : ["../../"], {
               relativeTo: this._activatedRoute,
            });
         },
         (err) => this.openSnackBar("Error", err?.error?.message || err?.message || "Could not save")
      );
   }

   createUserInformationForm(): UntypedFormGroup
   {
      return this._formBuilder.group({
         users: this._formBuilder.array([this.createUser()], [Validators.required]),
         dateOfRequest: [new Date(Date.now()), Validators.required],
         dateOfJoiningLeaving: [new Date(Date.now()), Validators.required],
         typeOfAccessRequired: [TypeOfAccessRequiredUAM.permanent],
         userLocation: [""],
         ifTemporaryDateForDeactivation: [""],
         typeOfUser: [TypeOfUserUAM.ApcerUser],
         typeOfUserOtherText: [""],
         designation: [""],
         department: [""],
         networkServicesToBeGrantedRevoked: this._formBuilder.group({
            emailAccess: [false],
            serverAccess: [false],
            "sharedDrive/folderAccess": [false],
            APCERNetworkVPNAccess: [false],
            others: [false],
         }),
         reportingManager: [""],
         accessToDistributionList: [false],
         comments: [""],
      });
   }

   createITDepartmentUseOnly()
   {
      return this._formBuilder.group({
         activeDirectoryAccountDeactivationDate: [""],
         activeDirectoryAccountDeletionDate: [""],
         comments: [""],
         executedBy: this._formBuilder.array([
            this._formBuilder.group({
               printedName: [""],
               signature: [""],
               date: [""],
            }),
         ]),
      });
   }

   createUserSystemDataAndEmailIdTreatment()
   {
      return this._formBuilder.group({
         userSystemData: [UserSystemDataUAM.Handover],
         dataHandOverTo: ["", [Validators.required]],
         endUserConfirmationOnReceiptOfData: ["", [Validators.required]],
         emailMailboxTransferredTo: ["", [Validators.required]],
         endUserConfirmationOnActivationOfMailbox: ["", [Validators.required]],
         emailIdForwardedTo: ["", [Validators.required]],
         dateTillEmailIdToRemainActive: ["", [Validators.required]],
         endUserConfirmatinoOnEmailForwarding: ["", [Validators.required]],
      });
   }

   createUAMApprovals(): UntypedFormGroup
   {
      const obj = { name: [""], signature: [""], approvalDate: [""] };
      return this._formBuilder.group({
         requestedBy: this._formBuilder.group(obj),
         headOfDepartmentDesignee: this._formBuilder.group(obj),
         itHeadDesignee: this._formBuilder.group(obj),
         dpoDesignee: this._formBuilder.group(obj),
      });
   }

   createUser(): UntypedFormGroup
   {
      return this._formBuilder.group({
         firstName: ["", [Validators.required]],
         lastName: ["", [Validators.required]],
         department: ["", [Validators.required]],
         location: ["", [Validators.required]],
         designation: ["", [Validators.required]],
         email: ["", [Validators.required]],
         remark: [""],
         actionType: [""],
      });
   }

   addUserToForm(): void
   {
      const frm = this.uamForm.get("windows.userInformation.users") as UntypedFormArray;
      frm.push(this.createUser());
   }

   removeUserFromForm(index: number): void
   {
      const frm = this.uamForm.get("windows.userInformation.users") as UntypedFormArray;
      if (frm.length > 1) frm.removeAt(index);
   }

   createAccessShareDrive(): UntypedFormGroup
   {
      return this._formBuilder.group({
         driveName: ["", [Validators.required]],
         folderName: ["", [Validators.required]],
         accessRights: [AccessRightsUAM.ReadOnly],
         grantRevoke: [GrantRevokeUAM.Revoke],
      });
   }

   addAccessToShareDriveForm(): void
   {
      const frm = this.uamForm.get("windows.accessToShareDrives") as UntypedFormArray;
      frm.push(this.createAccessShareDrive());
   }

   removeAccessToShareDriveForm(): void
   {
      const frm = this.uamForm.get("windows.accessToShareDrives") as UntypedFormArray;
      if (frm.length > 0) frm.removeAt(frm.length - 1);
   }

   openSnackBar(type: "Error" | "Info" | "Success", msg: string): void
   {
      this._snackBar.open(msg, "Close", {
         duration: 3000,
         verticalPosition: "top",
         horizontalPosition: "center",
         panelClass: type === "Error" ? "ow-snack-error" : type === "Info" ? "ow-snack-info" : "ow-snack-success",
      });
   }

   displayFnUser(user: IUser): string
   {
      return user && user.firstName ? user.firstName + " " + user.lastName : "";
   }
}