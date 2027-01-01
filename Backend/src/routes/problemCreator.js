const express = require('express');

const problemRouter =  express.Router();
const adminMiddleware = require("../middleware/adminMiddleware");
const {createProblem,updateProblem,deleteproblem,getProblemById,getAllProblem,solvedAllProblembyUser,submittedProblem,getSavedProblems,saveProblem,importSavedProblems} = require("../controllers/userProblem");
const userMiddleware = require("../middleware/userMiddleware");


problemRouter.post('/install-core', adminMiddleware, async(req,res)=>{try{res.json(await require('../services/installPracticeProblems')({force:true}));}catch{res.status(500).json({message:'Unable to install the practice library. Please retry.'});}});

// Create
problemRouter.post("/create",adminMiddleware ,createProblem);
problemRouter.put("/update/:id",adminMiddleware, updateProblem);
problemRouter.delete("/delete/:id",adminMiddleware, deleteproblem);


// Public: guests can browse and read problems. Running and submitting code still needs an account.
const optionalUser = require("../middleware/optionalUser");
problemRouter.get("/problemById/:id",optionalUser,getProblemById);
problemRouter.get("/getAllProblem", getAllProblem);
problemRouter.get("/saved",userMiddleware,getSavedProblems);
problemRouter.post("/saved/import",userMiddleware,importSavedProblems);
problemRouter.put("/saved/:id",userMiddleware,saveProblem);
problemRouter.get("/problemSolvedByUser",userMiddleware, solvedAllProblembyUser);
// problemRouter.get("submittedProblem/:pid",userMiddleware,submittedProblem)
problemRouter.get("/submittedProblem/:pid", userMiddleware, submittedProblem);

module.exports = problemRouter;

// fetch
// update
// delete 