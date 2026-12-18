import { Menu } from "antd";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
// import { getMenuPathByUrl } from "@/helper/global-helper";
import { useApp } from "@/presentation/stores/appStore";
import { adminMenu, getPathByTitle, type AdminMenuProps } from "@/presentation/navigation/adminMenu";

function renderMenuData(data: AdminMenuProps[], parentPath = "") {
        return Array.from(data).map(item => {
            const hasChildren = item.children && item.children.length > 0;
            const itemPath = parentPath ? `${parentPath}.${item.title}` : item.title;

            return {
                key: itemPath,
                label: item.title,
                icon: item?.icon ?? null,
                children: hasChildren ? renderMenuData(item.children, itemPath) : undefined,
            }
        });
}

function AdminMenu() {
    const { setSelectedMenu, selectedMenu, setBreadCrumbs, menuMode } = useApp();
    const [openKeys, setOpenKeys] = useState([]);
    const navigate = useNavigate();
    // const [selectedKeys, setSelectedKeys] = useState(selectedMenu.join("."));
    const handleMenuClick = async (e: { key: string }) => {
        return new Promise((resolve) => {
            const itemPath = e.key.split('.');
            const p = getPathByTitle(e.key);
            console.log({ key: e.key, itemPath: itemPath, p });
            setSelectedMenu(itemPath);
            setBreadCrumbs(itemPath);
            navigate(`/admin/${p}`);
            resolve(true);
        });
    };

    const handleOpenChange = (keys) => {
        setOpenKeys(keys); // Set the open keys for submenus
    };



    return (
        <Menu
            mode={menuMode}
            defaultSelectedKeys={selectedMenu}
            openKeys={openKeys}
            onClick={handleMenuClick}
            onOpenChange={handleOpenChange}
            theme="dark"
            items={renderMenuData(adminMenu)}
        />
    );
}


export default React.memo(AdminMenu);
