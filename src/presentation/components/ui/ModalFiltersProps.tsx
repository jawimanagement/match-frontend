import { type FormInstance } from "antd";
import React from "react";
import { type OptionsProps } from "@/presentation/components/ui/OptionsProps";

export interface ModalFiltersProps {
  onApply: (values: { [s: string]: any }) => void;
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
