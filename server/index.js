import mongoose from "mongoose";
import { app } from "./app.js";

const { MONGODB_URI, JWT_SECRET, PORT = 3000 } = process.env;
if (!MONGODB_URI || !JWT_SECRET) throw new Error("Set MONGODB_URI and JWT_SECRET");

await mongoose.connect(MONGODB_URI);
app.listen(PORT, () => console.log(`Running on port ${PORT}`));
