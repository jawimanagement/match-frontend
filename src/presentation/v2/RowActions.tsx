/* eslint-disable react-refresh/only-export-components */
import { App, Button, Dropdown, type MenuProps } from "antd";
import { DeleteOutlined, EllipsisOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";

export interface RowAction {
  key: string;
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  run: () => void | Promise<unknown>;
}

/** Put row commands behind a single keyboard-accessible menu. */
export default function RowActions({
  actions,
  disabled,
}: {
  actions: RowAction[];
  disabled?: boolean;
}) {
  const items: MenuProps["items"] = actions.map(
    ({ key, label, icon, danger }) => ({ key, label, icon, danger }),
  );
  return (
    <Dropdown
      trigger={["click"]}
      placement="bottomRight"
      menu={{
        items,
        onClick: ({ key }) => {
          void actions.find((action) => action.key === key)?.run();
        },
      }}
    >
      <Button
        type="text"
        aria-label="Row actions"
        disabled={disabled}
        icon={<EllipsisOutlined />}
      />
    </Dropdown>
  );
}

/** Keep destructive commands behind the same themed confirmation dialog. */
export function useConfirmRemoval() {
  const { modal, message } = App.useApp();
  return (title: string, run: () => Promise<unknown>) =>
    modal.confirm({
      title,
      icon: <DeleteOutlined />,
      okText: "Confirm",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await run();
        } catch (error) {
          void message.error(
            error instanceof Error
              ? error.message
              : "The record could not be removed.",
          );
          throw error;
        }
      },
    });
}
