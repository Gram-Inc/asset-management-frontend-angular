import { ActivatedRoute, ParamMap, Params, Router } from "@angular/router";

export interface ListQuery {
   q: string;
   page: number;
   limit: number;
   sort: string;
   order: "" | "asc" | "desc";
   filters: Record<string, string>;
}

/** Read the shared list URL. Missing page is 1 and missing limit is 10. */
export function readListQuery(params: ParamMap, filterKeys: string[] = []): ListQuery {
   const orderParam = params.get("order");
   const filters: Record<string, string> = {};
   filterKeys.forEach((key) => {
      filters[key] = params.get(key) || "";
   });
   const limit = Math.min(100, Math.max(1, Number(params.get("limit")) || 10));
   return {
      q: params.get("q") || "",
      page: Math.max(1, Number(params.get("page")) || 1),
      limit,
      sort: params.get("sort") || "",
      order: orderParam === "asc" ? "asc" : orderParam === "desc" ? "desc" : "",
      filters,
   };
}

/** Merge list params into the current URL. Blank values, page 1, and limit 10 are removed. */
export function writeListQuery(
   router: Router,
   route: ActivatedRoute,
   patch: Record<string, string | number | null | undefined>
): void {
   const queryParams: Params = {};
   Object.keys(patch).forEach((key) => {
      const raw = patch[key];
      const text = raw == null ? "" : String(raw).trim();
      const omit =
         text === "" ||
         (key === "page" && text === "1") ||
         (key === "limit" && text === "10");
      queryParams[key] = omit ? null : text;
   });
   router.navigate([], {
      relativeTo: route,
      queryParams,
      queryParamsHandling: "merge",
      replaceUrl: true,
   });
}

export function sortChoice(sort: string, order: string): string {
   if (!sort) return "";
   return `${sort}:${order === "asc" ? "asc" : "desc"}`;
}

export function applySortChoice(
   router: Router,
   route: ActivatedRoute,
   value: string
): void {
   if (!value) {
      writeListQuery(router, route, { sort: null, order: null, page: null });
      return;
   }
   const [sort, order] = value.split(":");
   writeListQuery(router, route, {
      sort,
      order: order === "asc" ? "asc" : "desc",
      page: null,
   });
}
