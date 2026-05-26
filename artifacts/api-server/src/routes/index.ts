import { Router, type IRouter } from "express";
import healthRouter from "./health";
import booksRouter from "./books.js";
import historyRouter from "./history.js";
import agentRouter from "./agent.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(booksRouter);
router.use(historyRouter);
router.use(agentRouter);

export default router;
