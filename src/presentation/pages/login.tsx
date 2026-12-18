import { Button, Card, Col, Form, Input, Row, Select, Skeleton } from "antd";
import { useEffect, useState } from "react";
import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/presentation/stores/authStore";
import { useApp } from "@/presentation/stores/appStore";
import CardHeader from "@/presentation/components/ui/cardHeader";
import { getEvents, getUsers } from "@/application/actions/global";
import { loginAction } from "@/application/actions/auth";

function Login() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState({});
  const navigate = useNavigate();
  const { setNotifier, apiURL } = useApp();
  const setUser = useAuth((state) => state.setUser);
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);

  // @mustofaonly : create endpoints to get all events and users without authentication, so that we can use them in the login page. This is because we need to select an event and a user to login.
  const getAllUser = async () => {
    setLoading((prev) => ({ ...prev, [0]: true }));
    await getUsers()
      .then((response) => setUsers(response.data))
      .catch((error) =>
        setNotifier({ type: "error", description: error.message }),
      )
      .finally(() => setLoading((prev) => ({ ...prev, [0]: false })));
  };

  // @mustofaonly : create endpoints to get all events and users without authentication, so that we can use them in the login page. This is because we need to select an event and a user to login.
  const getAllEvent = async () => {
    setLoading((prev) => ({ ...prev, [1]: true }));
    await getEvents()
      .then((response) => setEvents(response.data))
      .catch((error) =>
        setNotifier({ type: "error", description: error.message }),
      )
      .finally(() => setLoading((prev) => ({ ...prev, [1]: false })));
  };

  const submitForm = async (/** @type {any} */ values) => {
    // Handle form submission
    console.log(values);
    setLoading((prev) => ({ ...prev, [2]: true }));
    await loginAction(values)
      .then((response) => setUser({ ...response.info, token: response.token }))
      .then(() =>
        setNotifier({ type: "success", description: "Login success" }),
      )
      .then(() => navigate("/home"))
      .catch((error) =>
        setNotifier({ type: "error", description: error?.message }),
      )
      .finally(() => setLoading((prev) => ({ ...prev, [2]: false })));
  };

  // @mustofaonly :
  // Error: Calling setState synchronously within an effect can trigger cascading renders
  // Effects are intended to synchronize state between React and external systems such as manually updating the DOM, state management libraries, or other platform APIs. In general, the body of an effect should do one or both of the following:
  // * Update external systems with the latest state from React.
  // * Subscribe for updates from some external system, calling setState in a callback function when external state changes.
  // Calling setState synchronously within an effect body causes cascading renders that can hurt performance, and is not recommended. (https://react.dev/learn/you-might-not-need-an-effect).
  // @TODO: Refactor this and similar code to avoid calling setState synchronously within an effect body.
  useEffect(() => {
    getAllEvent();
    getAllUser();
  }, [apiURL]);

  const arenaItems = Array.from({ length: 10 }, (_, i) => ({
    label: `Arena ${i + 1}`,
    value: i + 1,
  }));

  return (
    <div className="p-4 flex justify-center">
      <Card className="w-full !max-w-md hover:!shadow-xl">
        <CardHeader />
        <Form
          name="loginForm"
          autoComplete="off"
          onFinish={submitForm}
          form={form}
        >
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item
                name="event_id"
                rules={[{ required: true, message: "Please select event!" }]}
              >
                {loading?.[1] && loading?.[1] === true ? (
                  <Skeleton.Input className="!w-full" />
                ) : (
                  <Select
                    placeholder={"Event"}
                    options={events}
                    loading={loading?.[1] && loading?.[1] === true}
                  />
                )}
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="user_id"
                rules={[{ required: true, message: "Please select user!" }]}
              >
                {loading?.[1] && loading?.[1] === true ? (
                  <Skeleton.Input className="!w-full" />
                ) : (
                  <Select
                    placeholder={"User"}
                    options={users}
                    loading={loading?.[0] && loading?.[0] === true}
                  />
                )}
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={24}>
            <Col span={12}>
              <Form.Item
                name="arena"
                rules={[{ required: true, message: "Please select arena!" }]}
              >
                <Select placeholder={"Arena"} options={arenaItems} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="access_pin"
                rules={[
                  { required: true, message: "Please input your Access PIN" },
                  { len: 6, message: "Access PIN must be 6 digits" },
                ]}
              >
                <Input.Password placeholder="Access PIN" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item>
            <Button
              loading={loading?.[2] && loading?.[2] === true}
              type="primary"
              htmlType="submit"
              className="w-full !font-bold"
            >
              Login
            </Button>
          </Form.Item>
        </Form>

        <div className="flex flex-row justify-between">
          <span
            onClick={() => navigate("/init-app")}
            className="uppercase !font-bold !text-blue-500 !cursor-pointer"
          >
            <LeftOutlined /> Back to Init App
          </span>

          <span
            onClick={() => navigate("/admin/login")}
            className="uppercase !font-bold !text-blue-500 !cursor-pointer"
          >
            Login as Admin <RightOutlined />
          </span>
        </div>
      </Card>
    </div>
  );
}

export default Login;
