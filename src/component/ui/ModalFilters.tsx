import React from "react";
import eventActions from "@/api/action/admin/event";
import genderActions from "@/api/action/admin/gender";
import golonganActions from "@/api/action/admin/golongan";
import kategoriActions from "@/api/action/admin/kategori";
import kelasActions from "@/api/action/admin/kelas";
import { useApp } from "@/hooks/appStore";
import { Button, Form, FormInstance, Modal, Select, Skeleton, Switch } from "antd";
import clsx from "clsx"

export interface ModalFiltersProps {
    onApply: (values: { [s: string]: any; }) => void;
    modalOpen: boolean;
    onClose: () => void;
    form: FormInstance<any>;
    showStatus?: boolean;
    addMoreFilters?: React.JSX.Element;
    getFilterData?: (value: { [s: string]: any[] }) => void;
    modalClassName?: string;
    formClassName?: string;
    formChildrenClassName?: string;
}

export default function ModalFilters({
    onApply,
    modalOpen,
    onClose,
    form,
    showStatus = true,
    addMoreFilters = null,
    getFilterData,
    modalClassName,
    formClassName,
    formChildrenClassName,
}: ModalFiltersProps) {
    const params = { onApply, modalOpen, onClose, form, showStatus, getFilterData };
    const { setNotifier } = useApp();
    const [gender, setGender] = React.useState([]);
    const [golongan, setGolongan] = React.useState([]);
    const [kategori, setKategori] = React.useState([]);
    const [kelas, setKelas] = React.useState([]);
    const [loading, setLoading] = React.useState({});
    const [events, setEvents] = React.useState([]);

    const getEvent = async () => {
        setLoading((prev) => ({ ...prev, [1]: true }))
        await eventActions.all()
            .then((response) => {
                setEvents(Array.from(response.data).map((item: { name: string; id: string }) => ({
                    label: item.name,
                    value: item.id,
                })));
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [1]: false })));
    }

    const getGender = async () => {
        setLoading((prev) => ({ ...prev, [2]: true }))
        await genderActions.all()
            .then((response) => {
                setGender(Array.from(response.data).map((item: { name: string; id: string }) => ({
                    label: item.name,
                    value: item.id,
                })));
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [2]: false })));
    }

    const getGolongan = async () => {
        setLoading((prev) => ({ ...prev, [3]: true }))
        await golonganActions.all()
            .then((response) => {
                setGolongan(Array.from(response.data).map((item: { name: string; id: string }) => ({
                    label: item.name,
                    value: item.id,
                })));
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [3]: false })));
    }

    const getKategori = async () => {
        setLoading((prev) => ({ ...prev, [4]: true }))
        await kategoriActions.all()
            .then((response) => {
                setKategori(Array.from(response.data).map((item: { name: string; id: string }) => ({
                    label: item.name,
                    value: item.id,
                })));
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [4]: false })));
    }

    const getKelas = async () => {
        setLoading((prev) => ({ ...prev, [5]: true }))
        await kelasActions.all()
            .then((response) => {
                setKelas(Array.from(response.data).map((item: { name: string; id: string }) => ({
                    label: item.name,
                    value: item.id,
                })));
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [5]: false })));
    }

    React.useEffect(() => {
        getEvent();
        getGender();
        getGolongan();
        getKategori();
        getKelas();
    }, []);

    React.useEffect(() => {
        if (getFilterData && typeof getFilterData === "function") {
            getFilterData({
                events,
                kategori,
                golongan,
                kelas,
                gender,
            });
        }
    }, [events, gender, golongan, kategori, kelas]);

    const handleApply = () => params.form.submit();

    const handleSubmit = (values: { [s: string]: any; }) => params.onApply(values);

    const onReset = () => params.form.resetFields();

    return (
        <Modal
            open={params.modalOpen}
            title="More filters"
            onCancel={params.onClose}
            footer={[
                <Button key={"reset"} onClick={onReset} variant="outlined" color="default">
                    Reset
                </Button>,
                <Button key={"apply"} onClick={handleApply} variant="solid" color="primary">
                    Apply
                </Button>,
            ]}
            centered
            className={clsx("", modalClassName)}
        >
            <Form
                name="filterForm"
                form={params.form}
                labelCol={{ span: 24 }}
                autoComplete="off"
                labelAlign="left"
                labelWrap
                className={clsx("", formClassName)}
                onFinish={handleSubmit}
                initialValues={{ "status": true }}
            >
                <div className={clsx("w-full grid grid-cols-1 md:grid-cols-2 gap-x-4 my-4 !gap-y-0", formChildrenClassName)}>
                    <Form.Item
                        name={"event_id"}
                        label="Event"
                        className="py-0 !mb-2"
                    >
                        {loading?.[1] ? <Skeleton.Input className="!w-full" /> : (

                            <Select
                                filterOption={(input, option) => {
                                    var _a;
                                    return (
                                        (_a = option === null || option === void 0 ? void 0 : option.label) !== null &&
                                            _a !== void 0
                                            ? _a
                                            : ''
                                    )
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={events}
                                placeholder="Select Event"
                                allowClear />
                        )}

                    </Form.Item>

                    <Form.Item
                        name={"kategori_id"}
                        label="Category"
                        className="py-0 !mb-2"
                    >

                        {loading?.[2] ? <Skeleton.Input className="!w-full" /> : (
                            <Select
                                filterOption={(input, option) => {
                                    var _a;
                                    return (
                                        (_a = option === null || option === void 0 ? void 0 : option.label) !== null &&
                                            _a !== void 0
                                            ? _a
                                            : ''
                                    )
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={kategori}
                                placeholder="Select Category"
                                allowClear />
                        )}
                    </Form.Item>

                    <Form.Item
                        name={"gender_id"}
                        label="Gender"
                        className="py-0 !mb-2"
                    >
                        {loading?.[3] ? <Skeleton.Input className="!w-full" /> : (
                            <Select
                                options={gender}
                                placeholder="Select Gender"
                                allowClear />
                        )}
                    </Form.Item>

                    <Form.Item
                        name={"golongan_id"}
                        label="Group"
                        className="py-0 !mb-2"
                    >
                        {loading?.[4] ? <Skeleton.Input className="!w-full" /> : (
                            <Select
                                filterOption={(input, option) => {
                                    var _a;
                                    return (
                                        (_a = option === null || option === void 0 ? void 0 : option.label) !== null &&
                                            _a !== void 0
                                            ? _a
                                            : ''
                                    )
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={golongan}
                                placeholder="Select Group"
                                allowClear />
                        )}
                    </Form.Item>

                    <Form.Item
                        name={"kelas_id"}
                        label="Class"
                        className="py-0 !mb-2"
                    >
                        {loading?.[5] ? <Skeleton.Input className="!w-full" /> : (
                            <Select
                                filterOption={(input, option) => {
                                    var _a;
                                    return (
                                        (_a = option === null || option === void 0 ? void 0 : option.label) !== null &&
                                            _a !== void 0
                                            ? _a
                                            : ''
                                    )
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={kelas}
                                placeholder="Select Class"
                                allowClear />
                        )}
                    </Form.Item>
                    {showStatus && (
                        <Form.Item
                            name={"status"}
                            label="Status"
                            className="py-0 !mb-2"
                        >
                            <Switch unCheckedChildren={"Unpaid"} checkedChildren={"Paid"} />
                        </Form.Item>
                    )}

                    {addMoreFilters && addMoreFilters}

                </div>
            </Form>
        </Modal>
    )
}