export default function AdminContainer({ children }) {
    return (
        <>
            {/* <AdminSidebar /> */}
            <div
                className="md:flex relative items-center space-y-2 md:space-y-0 justify-start">
                <div
                    className="flex items-center transition-all duration-400 md:justify-end md:w-80 md:ml-auto">
                    {/* <AdminBreadCrumb /> */}
                </div>
            </div>
            <div className="p-4 min-h-screen my-4">
                {children}
            </div>

        </>
    )
}