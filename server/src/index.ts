import { createV2Container } from "./main/v2";
import { createContainer } from "./main/container";
import { createHttpApp } from "./presentation/http/app";
import { ENV } from "./infrastructure/config/env";
const v2 = createV2Container();
void v2.initialize().catch(() => console.warn("V2 authentication will become ready when PostgreSQL is available"));
const app = createHttpApp(createContainer(), v2.router);
app.listen(Number(ENV.PORT), () => {
    console.log(`${ENV.MODE} server running on ${ENV.BASE_URL}:${ENV.PORT}`);
});
