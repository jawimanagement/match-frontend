import { useState } from "react";
import { Alert, Button, Form, Modal, Popconfirm, Radio, Select, Space, Spin } from "antd";
import { useQuery } from "@tanstack/react-query";
import { finishMatchRequestSchema, matchWinReasonSchema } from "@musthida/scoring-entities";
import type { FinishMatchRequest, MatchWinReason } from "@/application/v2/contracts";
import { useV2Api, useV2Write } from "./queries";

interface Fields {
  winner: string;
  remarks: MatchWinReason;
}

const reasons: Record<MatchWinReason, string> = {
  score: "Score",
  wmp: "WMP",
  technique: "Technique",
  disqualification: "Disqualification",
  surrend: "Surrend",
};

/** Select a result, review its advancement, then confirm the finish request. */
export default function FinishMatchForm({ id, onClose }: { id: string; onClose: () => void }) {
  const api = useV2Api();
  const [form] = Form.useForm<Fields>();
  const [confirmation, setConfirmation] = useState<FinishMatchRequest>();
  const finish = useV2Write(api.finishMatch, onClose);
  const query = useQuery({
    queryKey: ["match_schedule", "detail", id],
    queryFn: ({ signal }) => api.resources.match_schedule.detail(id, signal),
  });
  const selectedWinner = Form.useWatch("winner", form);
  const selectedReason = Form.useWatch("remarks", form);
  const row = query.data;
  const blue = typeof row?.blue_corner === "string" ? row.blue_corner : undefined;
  const red = typeof row?.red_corner === "string" ? row.red_corner : undefined;
  const ready = Boolean(row && selectedWinner && selectedReason && !query.isFetching);
  const choices = [
    { label: "Blue", value: blue ?? "unassigned_blue", disabled: !blue },
    { label: "Red", value: red ?? "unassigned_red", disabled: !red },
    { label: "Draw", value: "draw" },
    { label: "No Winner", value: "no_winner" },
  ];

  /** Convert the UI-only no-winner value and clear reasons for non-winning results. */
  function review(values: Fields) {
    const winner = values.winner === "no_winner" ? null : values.winner;
    if (winner !== null && winner !== "draw" && winner !== blue && winner !== red) {
      form.setFields([{ name: "winner", errors: ["The corners have changed. Select the result again."] }]);
      return;
    }
    setConfirmation(finishMatchRequestSchema.parse({
      match_schedule_id: id, winner,
      remarks: winner === null || winner === "draw" ? null : values.remarks,
    }));
  }

  const label = choices.find(choice => choice.value === selectedWinner)?.label;
  return (
    <Modal open title="Finish match" footer={null} onCancel={onClose}
      closable={!finish.isPending} maskClosable={!finish.isPending} keyboard={!finish.isPending}>
      {query.isPending ? <Spin /> : query.isError
        ? <Alert type="error" title={query.error.message} /> : (
          <Form form={form} layout="vertical" initialValues={{ remarks: "score" }}
            disabled={finish.isPending} onValuesChange={() => setConfirmation(undefined)} onFinish={review}>
            {finish.error && <Alert className="mb-4" type="error" title={finish.error.message} />}
            <Form.Item name="winner" label="Result" rules={[{ required: true, message: "Select a result." }]}>
              <Radio.Group options={choices} />
            </Form.Item>
            <Form.Item name="remarks" label="Win reason" rules={[{ required: true, message: "Select a win reason." }]}>
              <Select options={matchWinReasonSchema.options.map(value => ({ value, label: reasons[value] }))} />
            </Form.Item>
            <Space>
              <Button disabled={finish.isPending} onClick={onClose}>Cancel</Button>
              <Popconfirm open={Boolean(confirmation)} title={`Finish with ${label ?? "this result"}?`}
                description={row?.next_match_schedule_id
                  ? "This replaces the next match’s assigned corner, even if that match has started."
                  : "This saves the result and marks this match finished."}
                okText="Finish match" onCancel={() => setConfirmation(undefined)}
                onOpenChange={open => { if (!open) setConfirmation(undefined); }}
                onConfirm={() => {
                  if (confirmation) finish.mutate(confirmation);
                  setConfirmation(undefined);
                }}>
                <Button type="primary" htmlType="submit" disabled={!ready} loading={finish.isPending}>
                  Save result
                </Button>
              </Popconfirm>
            </Space>
          </Form>
        )}
    </Modal>
  );
}
