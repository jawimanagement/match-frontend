import React from "react";
import { Button, Dropdown } from "antd";
import { randomLetter } from "@/shared/utils/globals";
import dataTableUtils from "@/shared/utils/dataTable";

export type ExtrasProps = {
  type: "excel" | "pdf" | "custom";
  color?:
    | "primary"
    | "default"
    | "danger"
    | "blue"
    | "purple"
    | "cyan"
    | "green"
    | "magenta"
    | "pink"
    | "red"
    | "orange"
    | "yellow"
    | "volcano"
    | "geekblue"
    | "lime"
    | "gold"
    | undefined;
  label?: React.ReactNode;
  callback?: () => void | Promise<any>;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  extraType?: "button" | "dropdown";
  dropdownItems?: ExtrasProps[];
  exportFormat?: { column: string; format: any[][] }[];
  exportOptions?: { fileNamePrefix: string };
  visible?: boolean;
  btnVariant?: "link" | "dashed" | "text" | "solid" | "outlined" | "filled";
  btnType?: "link" | "dashed" | "primary" | "default" | "text";
  dropdownOptions?: { closeOnClick: boolean };
  key?: string;
};

export default function TableExtra({ item, columnItems, data }: { item: ExtrasProps; columnItems: any[]; data: any[] }) {
  const { visible } = item;
  const show = typeof visible === "undefined" ? true : visible;
  const [openDropdown, setOpenDropdown] =
    React.useState<boolean>(false);
  const handleClick = async (
    dropdownItem: ExtrasProps,
    columnItems: any[],
    data: any[],
  ) => {
    if (["moveUp", "moveDown"].includes(dropdownItem.key))
      setOpenDropdown(true);

    if (typeof dropdownItem?.callback === "function") {
      dropdownItem.callback(); // <-- Execute it
      return;
    }

    const isExcel = dropdownItem.type === "excel";
    const exportFn = isExcel
      ? dataTableUtils.exportToExcel
      : dataTableUtils.exportToPDF;

    const formattedData = data.map((item) => {
      const overrides = {};
      if (Array.isArray(dropdownItem?.exportFormat)) {
        dropdownItem.exportFormat.forEach(({ column, format }) => {
          const value = item[column];
          const [mapFrom, mapTo] = format;
          const idx = mapFrom.indexOf(value);
          if (idx !== -1) {
            overrides[column] = mapTo[idx];
          }
        });
      }
      return {
        ...item,
        ...overrides,
      };
    });

    const fileName = `${dropdownItem?.exportOptions?.fileNamePrefix ?? ""}_${new Date().toString()}`;
    await exportFn(columnItems, formattedData, fileName);
  };

  const handleOpenChange = (
    open: boolean,
    info: {
      source: "trigger" | "menu";
    },
  ) => {
    if (info.source === "trigger" || open) {
      setOpenDropdown(open);
    }
  };

  return item.type === "custom" && show ? (
    <>
      {item?.extraType === "dropdown" ? (
        <Dropdown
          {...(openDropdown ? { open: openDropdown } : {})}
          {...(openDropdown
            ? { onOpenChange: handleOpenChange }
            : {})}
          placement="bottom"
          trigger={["click"]}
          key={randomLetter()}
          menu={{
            items: item?.dropdownItems?.map(
              (dropdownItem: ExtrasProps) => ({
                key: dropdownItem?.key || randomLetter(),
                label:
                  dropdownItem.label ??
                  dropdownItem.type.toUpperCase(),
                icon: dropdownItem?.icon ?? null,
                disabled: dropdownItem?.disabled ?? false,
                loading: dropdownItem?.loading ?? false,
                color: dropdownItem?.color ?? "default",
              }),
            ),
            onClick: async (props) => {
              const selectedDropdownItem = item.dropdownItems.find(
                (r) => r?.key === props.key,
              );
              if (selectedDropdownItem) {
                await handleClick(
                  selectedDropdownItem,
                  columnItems,
                  data,
                );
              }
            },
          }}
        >
          <Button
            onClick={(e) => e.preventDefault()}
            disabled={item?.disabled ?? false}
            icon={item?.icon ?? null}
            loading={item?.loading ?? false}
            key={randomLetter()}
            color={item?.color ?? "default"}
            className="font-bold cursor-pointer"
            variant={item.btnVariant ?? "solid"}
            type={item.btnType ?? "default"}
          >
            {item.label ?? item.type.toUpperCase()}
          </Button>
        </Dropdown>
      ) : (
        <Button
          disabled={item?.disabled ?? false}
          icon={item?.icon ?? null}
          loading={item?.loading ?? false}
          key={randomLetter()}
          color={item?.color ?? "default"}
          onClick={item?.callback}
          className="font-bold cursor-pointer"
          variant={item.btnVariant ?? "solid"}
          type={item.btnType ?? "default"}
        >
          {item.label ?? item.type.toUpperCase()}
        </Button>
      )}
    </>
  ) : (
    <>
      {show && (
        <>
          {item.extraType === "dropdown" ? (
            <Dropdown
              {...(openDropdown ? { open: openDropdown } : {})}
              {...(openDropdown
                ? { onOpenChange: handleOpenChange }
                : {})}
              trigger={["click"]}
              placement="bottom"
              key={randomLetter()}
              menu={{
                items: item?.dropdownItems?.map(
                  (dropdownItem: ExtrasProps) => ({
                    key: dropdownItem?.key || randomLetter(),
                    label:
                      dropdownItem.label ??
                      dropdownItem.type.toUpperCase(),
                    icon: dropdownItem?.icon ?? null,
                    // onClick: dropdownItem.type === "excel" ? () => console.log("excel") : dropdownItem?.callback,
                    disabled: dropdownItem?.disabled ?? false,
                    loading: dropdownItem?.loading ?? false,
                    color: dropdownItem?.color ?? "default",
                  }),
                ),
                onClick: async (props) => {
                  const selectedDropdownItem =
                    item.dropdownItems.find(
                      (r) => r?.key === props.key,
                    );
                  if (selectedDropdownItem) {
                    await handleClick(
                      selectedDropdownItem,
                      columnItems,
                      data,
                    );
                  }
                },
              }}
            >
              <Button
                onClick={(e) => e.preventDefault()}
                type={item.btnType ?? "default"}
                disabled={item?.disabled ?? false}
                icon={item?.icon ?? null}
                loading={item?.loading ?? false}
                key={randomLetter()}
                color={item?.color ?? "default"}
                className="font-bold cursor-pointer"
                variant={item.btnVariant ?? "solid"}
              >
                {item.label ?? item.type.toUpperCase()}
              </Button>
            </Dropdown>
          ) : (
            <>
              {item.type === "excel" ? (
                <Button
                  type={item.btnType ?? "default"}
                  icon={item?.icon ?? null}
                  disabled={item?.disabled ?? false}
                  loading={item?.loading ?? false}
                  key={item.type}
                  color={item?.color ?? "primary"}
                  className="font-bold cursor-pointer"
                  variant={item.btnVariant ?? "solid"}
                >
                  {item.label ?? item.type.toUpperCase()}
                </Button>
              ) : (
                <Button
                  key={item.type}
                  color={item?.color ?? "primary"}
                  className="font-bold cursor-pointer"
                  variant="solid"
                >
                  {item.label ?? item.type.toUpperCase()}
                </Button>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}

