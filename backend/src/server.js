import app from "./app.js";
import { AI_PROVIDER } from "./config/provider.js";

const PORT = process.env.PORT || 3000;

app.listen(PORT, "127.0.0.1", () => {
    console.log(
        `Server running at http://localhost:${PORT}` +
        ` (AI provider: ${AI_PROVIDER})`
    );
});
