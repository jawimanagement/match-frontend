import type { AxiosInstance } from "axios";
import type { Page, ResourceApi, ResourceKey, Row } from "@/application/v2/contracts";
import { writeAction } from "@/application/v2/cache";
import { requestData } from "./client";

interface Routes {
  path: string;
  listPath?: string;
  deletePath?: string;
  access?: "read" | "revoke";
}

/** Bind the collection, detail, datatable and permitted write methods for one resource. */
export function resourceApi(client: AxiosInstance, prefix: ResourceKey, routes: Routes): ResourceApi {
  const { path } = routes;
  const listPath = routes.listPath ?? path + "/list";
  const deletePath = routes.deletePath ?? path + "/delete";
  return {
    all: (params, signal) => requestData<Row[]>(client, { url: path, signal }, params),
    list: (params, signal) => requestData<Page<Row>>(client, { url: listPath, signal }, params),
    detail: (id, signal) => requestData<Row>(client, { url: path + "/" + encodeURIComponent(id), signal }),
    ...(routes.access ? {} : {
      create: writeAction(prefix, data => requestData<Row>(client, { method: "POST", url: path, data })),
      update: writeAction(prefix, data => requestData<Row>(client, { method: "PUT", url: path, data })),
    }),
    ...(routes.access === "read" ? {} : {
      remove: writeAction(prefix, id => requestData<{ deleted: boolean }>(client, {
        method: "DELETE", url: deletePath + "/" + encodeURIComponent(id),
      })),
    }),
  };
}
