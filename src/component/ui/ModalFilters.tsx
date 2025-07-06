import React from "react";
import eventActions from "@/api/action/admin/event";
import genderActions from "@/api/action/admin/gender";
import golonganActions from "@/api/action/admin/golongan";
import kategoriActions from "@/api/action/admin/kategori";
import kelasActions from "@/api/action/admin/kelas";
import { useApp } from "@/hooks/appStore";
import { Button, Drawer, Form, FormInstance, Modal, Select, Skeleton, Switch } from "antd";
import clsx from "clsx"

interface OptionsType {
    allowClear?: boolean;
    isMultiple?: boolean;
    show?: boolean;
    excludeID?: string[];
    includeOnly?: string[];
}

interface OptionsProps {
    event?: OptionsType;
    category?: OptionsType;
    group?: OptionsType;
    gender?: OptionsType;
    class?: OptionsType;
}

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
    options?: OptionsProps;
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
    options,
}: ModalFiltersProps) {
    const params = { onApply, modalOpen, onClose, form, showStatus, getFilterData };
    const { setNotifier } = useApp();
    const [gender, setGender] = React.useState([]);
    const [golongan, setGolongan] = React.useState([]);
    const [kategori, setKategori] = React.useState([]);
    const [kelas, setKelas] = React.useState([]);
    const [loading, setLoading] = React.useState({});
    const [events, setEvents] = React.useState([]);

    const opt: OptionsProps = {
        class: { show: true, isMultiple: true, allowClear: true, includeOnly: [], excludeID: [], ...options?.class },
        event: { show: true, isMultiple: true, allowClear: true, includeOnly: [], excludeID: [], ...options?.event },
        category: { show: true, isMultiple: true, allowClear: true, includeOnly: [], excludeID: [], ...options?.category },
        group: { show: true, isMultiple: true, allowClear: true, includeOnly: [], excludeID: [], ...options?.group },
        gender: { show: true, isMultiple: true, allowClear: true, includeOnly: [], excludeID: [], ...options?.gender },
    }

    const getEvent = async () => {
        setLoading((prev) => ({ ...prev, [1]: true }))
        await eventActions.all()
            .then((response) => {
                let data = Array.from(response.data).map((item: { name: string; id: string }) => ({
                    label: item.name,
                    value: item.id,
                }));

                if (opt.event.includeOnly.length > 0) {
                    data = data.filter(item => opt.event.includeOnly.includes(item.value));
                } else if (opt.event.excludeID.length > 0) {
                    data = data.filter(item => !opt.event.excludeID.includes(item.value));
                }

                setEvents(data);
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [1]: false })));
    }

    const getGender = async () => {
        setLoading((prev) => ({ ...prev, [2]: true }))
        await genderActions.all()
            .then((response) => {
                let data = Array.from(response.data).map((item: { name: string; id: string }) => ({
                    label: item.name,
                    value: item.id,
                }));

                if (opt.gender.includeOnly.length > 0) {
                    data = data.filter(item => opt.gender.includeOnly.includes(item.value));
                } else if (opt.gender.excludeID.length > 0) {
                    data = data.filter(item => !opt.gender.excludeID.includes(item.value));
                }

                setGender(data);
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [2]: false })));
    }

    const getGolongan = async () => {
        setLoading((prev) => ({ ...prev, [3]: true }))
        await golonganActions.all()
            .then((response) => {
                let data = Array.from(response.data).map((item: { name: string; id: string }) => ({
                    label: item.name,
                    value: item.id,
                }));

                if (opt.group.includeOnly.length > 0) {
                    data = data.filter(item => opt.group.includeOnly.includes(item.value));
                } else if (opt.group.excludeID.length > 0) {
                    data = data.filter(item => !opt.group.excludeID.includes(item.value));
                }

                setGolongan(data);
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [3]: false })));
    }

    const getKategori = async () => {
        setLoading((prev) => ({ ...prev, [4]: true }))
        await kategoriActions.all()
            .then((response) => {
                let data = Array.from(response.data).map((item: { name: string; id: string }) => ({
                    label: item.name,
                    value: item.id,
                }));

                if (opt.category.includeOnly.length > 0) {
                    data = data.filter(item => opt.category.includeOnly.includes(item.value));
                } else if (opt.category.excludeID.length > 0) {
                    console.log({ opt });
                    data = data.filter(item => !opt.category.excludeID.includes(item.value));
                }

                setKategori(data);
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [4]: false })));
    }

    const getKelas = async () => {
        setLoading((prev) => ({ ...prev, [5]: true }))
        await kelasActions.all()
            .then((response) => {
                let data = Array.from(response.data).map((item: { name: string; id: string }) => ({
                    label: item.name,
                    value: item.id,
                }));

                if (opt.class.includeOnly.length > 0) {
                    data = data.filter(item => opt.class.includeOnly.includes(item.value));
                } else if (opt.class.excludeID.length > 0) {
                    data = data.filter(item => !opt.class.excludeID.includes(item.value));
                }

                setKelas(data);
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
        <Drawer
            open={params.modalOpen}
            title="More filters"
            onClose={params.onClose}
            extra={[
                <Button className="mx-2" key={"reset"} onClick={onReset} variant="outlined" color="default">
                    Reset
                </Button>,
                <Button className="mx-2" key={"apply"} onClick={handleApply} variant="solid" color="primary">
                    Apply
                </Button>,
            ]}
            // centered
            className={clsx("", modalClassName)}
            size="large"
        >
            <Form
                name="filterForm"
                form={params.form}
                labelCol={{ span: 24 }}
                autoComplete="off"
                labelAlign="left"
                layout="vertical"
                labelWrap
                className={clsx("", formClassName)}
                onFinish={handleSubmit}
                initialValues={{ "status": true }}
            >
                <div className={clsx("w-full grid grid-cols-1 md:grid-cols-2 gap-x-4 !gap-y-0", formChildrenClassName)}>
                    {(opt.event?.show && opt.event?.show === true) && (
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
                                    maxTagCount={"responsive"}
                                    placeholder="Select Event"
                                    {...(opt.event?.allowClear && opt.event?.allowClear === true) && { allowClear: true }}
                                    {...(opt.event?.isMultiple && opt.event?.isMultiple === true) && { mode: "multiple" }}
                                />
                            )}

                        </Form.Item>
                    )}

                    {(opt.category?.show && opt.category?.show === true) && (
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
                                    maxTagCount={"responsive"}
                                    placeholder="Select Category"
                                    {...(opt.category?.allowClear && opt.category?.allowClear === true) && { allowClear: true }}
                                    {...(opt.category?.isMultiple && opt.category?.isMultiple === true) && { mode: "multiple" }}
                                />
                            )}
                        </Form.Item>
                    )}

                    {(opt.gender?.show && opt.gender?.show === true) && (
                        <Form.Item
                            name={"gender_id"}
                            label="Gender"
                            className="py-0 !mb-2"
                        >
                            {loading?.[3] ? <Skeleton.Input className="!w-full" /> : (
                                <Select
                                    options={gender}
                                    placeholder="Select Gender"
                                    maxTagCount={"responsive"}
                                    allowClear
                                    {...(opt.gender?.allowClear && opt.gender?.allowClear === true) && { allowClear: true }}
                                    {...(opt.gender?.isMultiple && opt.gender?.isMultiple === true) && { mode: "multiple" }}
                                />
                            )}
                        </Form.Item>
                    )}

                    {(opt.group?.show && opt.group?.show === true) && (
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
                                    maxTagCount={"responsive"}
                                    {...(opt.group?.allowClear && opt.group?.allowClear === true) && { allowClear: true }}
                                    {...(opt.group?.isMultiple && opt.group?.isMultiple === true) && { mode: "multiple" }}
                                />
                            )}
                        </Form.Item>
                    )}


                    {(opt.class?.show && opt.class?.show === true) && (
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
                                    maxTagCount={"responsive"}
                                    placeholder="Select Class"
                                    {...(opt.class?.allowClear && opt.class?.allowClear === true) && { allowClear: true }}
                                    {...(opt.class?.isMultiple && opt.class?.isMultiple === true) && { mode: "multiple" }}
                                />
                            )}
                        </Form.Item>
                    )}
                    {showStatus && (
                        <Form.Item
                            name={"status"}
                            label="Paid"
                            className="py-0 !mb-2"
                        >
                            <Switch unCheckedChildren={"No"} checkedChildren={"Yes"} />
                        </Form.Item>
                    )}

                    {addMoreFilters && addMoreFilters}

                </div>
            </Form>
        </Drawer>
    )
}