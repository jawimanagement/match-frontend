import { Alert, Button, Card, Form, Input } from "antd";
import { useQueryClient } from "@tanstack/react-query";
import { useV2Api, useV2Write } from "./queries";
import { clearPrivateV2Queries, currentUserKey } from "./query-cache";

/** Sign in and discard form state when the authenticated workspace opens. */
export default function SignIn({
  sessionError,
}: {
  sessionError?: Error | null;
}) {
  const api = useV2Api();
  const client = useQueryClient();
  const login = useV2Write(api.auth.login, (data) => {
    clearPrivateV2Queries(client);
    client.setQueryData(currentUserKey, data.user_info);
  });
  return (
    <Card title="Sign in to continue" className="v2-login-card">
      {(sessionError || login.error) && (
        <Alert
          className="mb-4"
          type="error"
          title={(login.error ?? sessionError)?.message}
        />
      )}
      <Form layout="vertical" onFinish={(values) => login.mutate(values)}>
        <Form.Item
          name="username"
          label="Username"
          rules={[{ required: true }]}
        >
          <Input autoComplete="username" />
        </Form.Item>
        <Form.Item
          name="password"
          label="Password"
          rules={[{ required: true }]}
        >
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Button
          type="primary"
          htmlType="submit"
          loading={login.isPending}
          block
        >
          Sign in
        </Button>
      </Form>
    </Card>
  );
}
