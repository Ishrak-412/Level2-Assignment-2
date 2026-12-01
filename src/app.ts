import express from 'express';
import cors from "cors"
import { authRoute } from './modules/auth/auth.route';

const app = express()

app.use(cors({origin:"http://localhost:3000/"}))
app.use(express.json())
app.use(express.urlencoded({extended: true}))

app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.use("/api/v1/auth", authRoute)

export default app;