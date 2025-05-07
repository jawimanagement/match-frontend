export default function CardHeader() {
    return (
        <div className="flex flex-row items-center justify-between">
            <img src="/logo-blue.png" alt="Logo" className="md:w-[35%]" />
            <div className="flex flex-col ml-2">
                <h2 className="text-xl font-bold text-start uppercase">
                    Jawara Indonesia Management
                </h2>
                <p className="text-gray-500 text-sm text-start">
                    Innovating Pencak Silat Things
                </p>
            </div>
        </div>
    )
}