import app from "./app";
import { initDB } from "./config/db";
import config from "./config/env";


const main = async() => {
    try {
        await initDB();

        app.listen(config.port , () => {
            console.log(`Example app listening on port ${config.port}`)
        })
    } catch (error) {
        console.log("Failed to run server", error)
    }
}

main();