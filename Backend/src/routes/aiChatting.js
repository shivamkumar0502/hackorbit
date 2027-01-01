const express = require('express');
const userMiddleware = require("../middleware/userMiddleware");
const aiRouter = express.Router();
const solveDoubt = require("../controllers/solveDoubt");

aiRouter.post('/chat',userMiddleware,solveDoubt);
aiRouter.post('/review',userMiddleware,require('../controllers/codeReview'));


module.exports = aiRouter;