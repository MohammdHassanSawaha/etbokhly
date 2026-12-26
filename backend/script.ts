import { app } from "./app.js";
import { positiveInt } from "./utils/schema.js";

const port = positiveInt.refine((port) => port <= 65535).parse(process.env.PORT ?? 4000);

app.listen(port, () => console.log("server is running on port " + port));
