import type { Router } from "express";
import type { PeerConfigurationUseCases } from "../../../application/v2/peer-configuration";
import { ApiError } from "../../../domain/v2/contracts";
import { workflowId } from "../../../shared/v2/competition-schemas";
import {
  localNodeSettings,
  peerSettings,
  peerRevisionBody,
  peerConfirmationBody,
  authorityAssignment,
  adoptionBody,
  activationBody,
  executionTransferBody,
} from "../../../shared/v2/peer-configuration";
import { getCurrentUser } from "./current-user";
import { success, wrap } from "./http";
import type { SessionGuards } from "./session-routes";
import {
  applicationRef,
  applicationPageQuery,
  attemptPageQuery,
  deliveryHistoryQuery,
  pullHistoryQuery,
} from "../../../shared/v2/peer-recovery";

/** Wire peer commands through existing cookies, CSRF, JSON admission and success/error formatting. */
export function registerPeerConfiguration(
  router: Router,
  service: PeerConfigurationUseCases | undefined,
  { protectedRoute, requireJsonWrite }: SessionGuards,
) {
  /** Reject optional older adapters before attempting a configuration mutation. */
  function ready() {
    if (!service)
      throw new ApiError(
        503,
        "PEERS_NOT_CONFIGURED",
        "Peer configuration is unavailable",
      );
    return service;
  }
  router.use("/log/service/peers", (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  router.get(
    "/log/service/peers",
    protectedRoute,
    wrap(async (req, res) =>
      success(res, await ready().read(getCurrentUser(req))),
    ),
  );
  router.get(
    "/log/service/peers/authorities",
    protectedRoute,
    wrap(async (req, res) => {
      if (Object.keys(req.query).length)
        throw new ApiError(
          400,
          "INVALID_REQUEST",
          "The authority registry read takes no parameters",
        );
      return success(res, await ready().authorities(getCurrentUser(req)));
    }),
  );
  router.post(
    "/log/service/peers/authorities",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      if (Object.keys(req.query).length)
        throw new ApiError(
          400,
          "INVALID_REQUEST",
          "Assignment does not accept query parameters",
        );
      return success(
        res,
        await ready().assignAuthority(
          authorityAssignment.parse(req.body),
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.post(
    "/log/service/peers/authorities/execution",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      return success(
        res,
        await ready().transferExecution(
          executionTransferBody.parse(req.body),
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.get(
    "/log/service/peers/forwarding/:id/attempts",
    protectedRoute,
    wrap(async (req, res) =>
      success(
        res,
        await ready().forwardingHistory(
          workflowId.parse(req.params.id),
          deliveryHistoryQuery.parse(req.query).before,
          getCurrentUser(req),
        ),
      ),
    ),
  );
  router.get(
    "/log/service/peers/pulls/:id/attempts",
    protectedRoute,
    wrap(async (req, res) =>
      success(
        res,
        await ready().pullHistory(
          workflowId.parse(req.params.id),
          pullHistoryQuery.parse(req.query).before_claim,
          getCurrentUser(req),
        ),
      ),
    ),
  );
  router.get(
    "/log/service/peers/mode",
    protectedRoute,
    wrap(async (req, res) => {
      if (Object.keys(req.query).length)
        throw new ApiError(
          400,
          "INVALID_REQUEST",
          "The peer mode read takes no parameters",
        );
      return success(res, await ready().peerMode(getCurrentUser(req)));
    }),
  );
  router.post(
    "/log/service/peers/mode/adopt",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      const body = adoptionBody.parse(req.body);
      return success(
        res,
        await ready().adopt(body.scope_id, getCurrentUser(req)),
      );
    }),
  );
  router.post(
    "/log/service/peers/mode/enable",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      peerConfirmationBody.parse(req.body);
      return success(res, await ready().enablePeerMode(getCurrentUser(req)));
    }),
  );
  router.post(
    "/log/service/peers/:id/activate",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      return success(
        res,
        await ready().activate(
          workflowId.parse(req.params.id),
          activationBody.parse(req.body),
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.get(
    "/log/service/peers/applications",
    protectedRoute,
    wrap(async (req, res) => {
      const query = applicationPageQuery.parse(req.query);
      const after = query.after_origin_node_id
        ? {
            origin_node_id: query.after_origin_node_id,
            group_id: query.after_group_id!,
          }
        : undefined;
      return success(
        res,
        await ready().applications(after, getCurrentUser(req)),
      );
    }),
  );
  router.get(
    "/log/service/peers/applications/:origin/:group/attempts",
    protectedRoute,
    wrap(async (req, res) => {
      const ref = applicationRef.parse({
        origin_node_id: req.params.origin,
        group_id: req.params.group,
      });
      return success(
        res,
        await ready().applicationHistory(
          ref,
          attemptPageQuery.parse(req.query).before_claim,
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.post(
    "/log/service/peers/applications/:origin/:group/retry",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      peerConfirmationBody.parse(req.body);
      if (Object.keys(req.query).length)
        throw new ApiError(
          400,
          "INVALID_REQUEST",
          "Retry does not accept query parameters",
        );
      return success(
        res,
        await ready().retryApplication(
          applicationRef.parse({
            origin_node_id: req.params.origin,
            group_id: req.params.group,
          }),
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.put(
    "/log/service/peers/node",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      return success(
        res,
        await ready().saveLocal(
          localNodeSettings.parse(req.body),
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.post(
    "/log/service/peers",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      return success(
        res,
        await ready().savePeer(
          peerSettings.parse(req.body),
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.post(
    "/log/service/peers/:id/test",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      const body = peerRevisionBody.parse(req.body);
      return success(
        res,
        await ready().testPeer(
          workflowId.parse(req.params.id),
          body.revision_id,
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.post(
    "/log/service/peers/:id/credential",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      peerConfirmationBody.parse(req.body);
      return success(
        res,
        await ready().issueCredential(
          workflowId.parse(req.params.id),
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.post(
    "/log/service/peers/:id/pause",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      peerConfirmationBody.parse(req.body);
      return success(
        res,
        await ready().pausePeer(
          workflowId.parse(req.params.id),
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.post(
    "/log/service/peers/forwarding/:id/retry",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      peerConfirmationBody.parse(req.body);
      return success(
        res,
        await ready().retryForward(
          workflowId.parse(req.params.id),
          getCurrentUser(req),
        ),
      );
    }),
  );
}
