import { useState } from "react";
import { Alert, Form, InputNumber, Modal, Typography } from "antd";
import type { NodeCapability, PeerView } from "@/application/v2/peer-configuration";
import { useV2Api, useV2Write } from "./queries";

/** Confirm activation of one verified peer; the service re-checks identity, registry and peer mode first. */
export default function PeerActivationDialog({ peer, localCapabilities, onClose, onActivated }: {
  peer: PeerView | undefined; localCapabilities: NodeCapability[]; onClose(): void; onActivated(message: string): void;
}) {
  const api = useV2Api();
  const activate = useV2Write(api.logService.peers.activatePeer);
  const [generation, setGeneration] = useState<number | null>(null);
  const [error, setError] = useState<string>();
  const pulls = !!peer && peer.capabilities.includes("cloud") && localCapabilities.includes("centralized");
  const subscribes = !!peer && peer.capabilities.includes("centralized") && localCapabilities.includes("cloud");

  /** Submit the exact saved revision; a changed draft must be verified again before activation. */
  async function submit() {
    if (!peer) return;
    setError(undefined);
    try {
      const result = await activate.mutateAsync({ id: peer.id, revision_id: peer.revision_id, cloud_generation: pulls ? generation : null });
      onActivated(result.subscription_generation ? `Peer activated. Cloud subscription generation ${result.subscription_generation} waits for the subscriber's baseline.` : "Peer activated");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Unable to activate the peer"); }
  }

  return <Modal title={`Activate ${peer?.name || "peer"}?`} open={!!peer} onCancel={onClose} onOk={() => void submit()} okText="Activate"
    okButtonProps={{ loading: activate.isPending, disabled: pulls && !generation }} destroyOnHidden>
    {error && <Alert showIcon type="error" title={error} className="mb-4" />}
    <Typography.Paragraph>The service verifies the recipient's identity and authority registry again, then starts exchanging the selected complete events ({peer?.event_ids.length ?? 0} scopes) with this peer.</Typography.Paragraph>
    <Typography.Paragraph type="secondary">Accepted changes from the permitted original nodes are applied here; local changes are forwarded to the recipient. Pausing later keeps stored work.</Typography.Paragraph>
    {subscribes && <Alert showIcon type="info" className="mb-4" title="Cloud subscription" description="A cloud subscription for this centralized node is created. It first needs a baseline snapshot; share the generation shown after activation with the subscriber." />}
    {pulls && <Form layout="vertical">
      <Form.Item label="Cloud subscription generation" htmlFor="activation-generation" required extra="Shown on the cloud installation after it activated this node. A new pull starts with a baseline snapshot.">
        <InputNumber id="activation-generation" min={1} precision={0} value={generation} onChange={value => setGeneration(value)} style={{ width: "100%" }} />
      </Form.Item>
    </Form>}
  </Modal>;
}
