import { Menu } from "antd";
import React, { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
// import { getMenuPathByUrl } from "@/helper/global-helper";
import { useApp } from "@/hooks/appStore";
import { adminMenu, getPathByTitle } from "@/utils/globals";

function AdminMenu() {
    const { setSelectedMenu, selectedMenu, setBreadCrumbs, menuMode } = useApp();
    const [openKeys, setOpenKeys] = useState([]);
    const navigate = useNavigate();
    // const [selectedKeys, setSelectedKeys] = useState(selectedMenu.join("."));

    // @ts-ignore
    const handleMenuClick = async (/** @type {{ key: string; }} */ e) => {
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

    /**
     * 
     * @param {import("@/utils/globals").AdminMenuProps[]} menuItems 
     * @param {string} parentPath 
     * @returns 
     */
    const renderMenuItems = (menuItems, parentPath = "") => {
        return menuItems.map((item) => {
            const itemPath = parentPath ? `${parentPath}.${item.title}` : item.title;
            if (item.children && item.children.length > 0) {
                return (
                    <React.Fragment key={itemPath}>
                        <Menu.SubMenu
                            className="!text-white group"
                            key={itemPath}
                            title={item.title}
                            // icon={<DynamicIcon name={item.icon} />}
                            icon={item.icon}
                            popupClassName="ant-menu-dark"
                            disabled={item.disabled}
                        >
                            {renderMenuItems(item.children, itemPath)}
                        </Menu.SubMenu>
                    </React.Fragment>
                );
            }

            return (
                <React.Fragment key={itemPath}>
                    <Menu.Item
                        onClick={() => navigate(`/admin/${item.path}`)}
                        className="group"
                        key={itemPath}
                        icon={item.icon}
                        disabled={item.disabled}
                    >
                        {item.title}
                    </Menu.Item>
                </React.Fragment>
            )
        });
    }

    const renderMenuData = useCallback((data, parentPath = "") => {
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
    }, []);

    return (
        <Menu
            mode={menuMode}
            defaultSelectedKeys={selectedMenu}
            openKeys={openKeys}
            // @ts-ignore
            onClick={handleMenuClick}
            onOpenChange={handleOpenChange}
            theme="dark"
            items={renderMenuData(adminMenu)}
        />
    );
}


export default React.memo(AdminMenu);
