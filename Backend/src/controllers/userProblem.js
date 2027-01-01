const {getLanguageById,submitBatch,submitToken} = require("../utils/problemUtility");
const Problem = require("../models/problem");
const User = require("../models/user");
const Submission = require("../models/submission");
const solutionVideo = require("../models/solutionVideo");

const createProblem = async (req,res)=>{

    const {title,description,difficulty,tags,
        visibleTestCases,hiddenTestCases,startCode,
        referenceSolution, problemCreator
    } = req.body;


    try{
       
      for(const {language,completeCode} of referenceSolution){
         

        // source_code:
        // language_id:
        // stdin: 
        // expectedOutput:

        const languageId = getLanguageById(language);
          
        // I am creating Batch submission
        const submissions = visibleTestCases.map((testcase)=>({
            source_code:completeCode,
            language_id: languageId,
            stdin: testcase.input,
            expected_output: testcase.output
        }));


        const submitResult = await submitBatch(submissions);
        // console.log(submitResult);

        const resultToken = submitResult.map((value)=> value.token);

        // ["db54881d-bcf5-4c7b-a2e3-d33fe7e25de7","ecc52a9b-ea80-4a00-ad50-4ab6cc3bb2a1","1b35ec3b-5776-48ef-b646-d5522bdeb2cc"]
        
       const testResult = await submitToken(resultToken);

      //  console.log(testResult);

       for(const test of testResult){
        if(test.status_id!=3){
         return res.status(400).send("Error Occured");
        }
       }

      }


      // We can store it in our DB

    const userProblem =  await Problem.create({
        ...req.body,
        problemCreator: req.result._id
      });

      forgetProblemList();
      res.status(201).send("Problem Saved Successfully");
    }
    catch(err){
        res.status(400).send("Error: "+err);
    }
}
          

const updateProblem = async(req,res)=>{
const {id}=  req.params;
const {title,description,difficulty,tags,
        visibleTestCases,hiddenTestCases,startCode,
        referenceSolution, problemCreator
    } = req.body;

try{

  if(!id){
    return res.status(400).send("Missing ID Failed");
  }
  const DsaProblem = Problem.findById(id);
  if(!DsaProblem)
  {
    return res.status(404).send("ID is Not persent in server");
  }

  for(const {language,completeCode} of referenceSolution){
         

        // source_code:
        // language_id:
        // stdin: 
        // expectedOutput:

        const languageId = getLanguageById(language);
          
        // I am creating Batch submission
        const submissions = visibleTestCases.map((testcase)=>({
            source_code:completeCode,
            language_id: languageId,
            stdin: testcase.input,
            expected_output: testcase.output
        }));


        const submitResult = await submitBatch(submissions);
        // console.log(submitResult);

        const resultToken = submitResult.map((value)=> value.token);

        // ["db54881d-bcf5-4c7b-a2e3-d33fe7e25de7","ecc52a9b-ea80-4a00-ad50-4ab6cc3bb2a1","1b35ec3b-5776-48ef-b646-d5522bdeb2cc"]
        
       const testResult = await submitToken(resultToken);

    //    console.log(testResult);

       for(const test of testResult){
        if(test.status_id!=3){
         return res.status(400).send("Error Occured");
        }
       }

      }

      const newProblem = await Problem.findByIdAndUpdate(id, {...req.body},{runValidators:true,new:true});
      forgetProblemList();
      res.status(200).send(newProblem);
}
catch(err){
  res.status(500).send("Error");
}


}

const deleteproblem =async(req,res)=>{
  const {id} = req.params;
  try{
    if(!id)
      return res.status(400).send("ID Missing");

   const deletedproblem=await Problem.findByIdAndDelete(id);
   if(!deletedproblem)
    return res.status(404).send("Problem is Missing");

    forgetProblemList();
    res.status(200).send('Problem deleted successfully');
  }
  catch(err){
    res.status(500).send("Error: " +err);
  }
}

const getProblemById = async(req,res)=>{
   const {id} = req.params;
  try{
    if(!id)
      return res.status(400).send("ID Missing");

    const getProblem = await Problem.findById(id).select(
  "_id title description difficulty tags visibleTestCases startCode referenceSolution functionMode codeVersion methodName functionSignature functionReturn solutionSteps"
).lean();

   // video ka jo bhi url wagera le aao
   
   if(!getProblem)
    return res.status(404).send("Problem is Missing");
    // Guests can read the statement. Solutions and the editorial video need an account.
    if(!req.result){delete getProblem.referenceSolution;delete getProblem.solutionSteps;}
    if(getProblem.functionMode) {
      const {formatExample,describeFunction}=require('../data/functionPrograms');
      getProblem.functionDescription=describeFunction(getProblem.methodName,getProblem.description);
      getProblem.visibleTestCases=getProblem.visibleTestCases.map(test=>({...test,displayInput:formatExample(getProblem.methodName,test.input)}));
    }
    if(!getProblem.startCode?.some(item=>item.language?.toLowerCase()==='python'))getProblem.startCode=[...(getProblem.startCode||[]),require('../data/pythonDriver').startCode(getProblem)];
    const videos = req.result ? await solutionVideo.findOne({problemId:id}).sort({createdAt:-1}) : null;

    if(videos){
      getProblem.secureUrl=videos.secureUrl;
      getProblem.thumbnailUrl=videos.thumbnailUrl;
      getProblem.duration=videos.duration;

      // console.log(getProblem);
      // console.log(getProblem.duration);

     return res.status(200).send(getProblem);
    }
    res.status(200).send(getProblem);
  }
  catch(err){
  console.error("getProblemById Error:", err);
  res.status(500).send("Error: " + err.message);
}

}


// const getProblemById = async (req, res) => {
//   const { id } = req.params;

//   try {
//     if (!id) {
//       return res.status(400).json({ message: "ID Missing" });
//     }

//     const problem = await Problem.findById(id).select(
//       "_id title description difficulty tags visibleTestCases startCode referenceSolution functionMode codeVersion methodName functionSignature functionReturn solutionSteps"
//     );

//     if (!problem) {
//       return res.status(404).json({ message: "Problem not found" });
//     }

//     // Fetch related videos
//     const videos = await solutionVideo.find({ problemId: id });

//     return res.status(200).json({
//       ...problem.toObject(),
//       videos: videos || [],
//     });

//   } catch (err) {
//     console.error("getProblemById Error:", err);
//     return res.status(500).json({
//       message: "Internal Server Error",
//       error: err.message,
//     });
//   }
// };


// The list is public, so repeated requests share one database read.
let problemList = null;
const forgetProblemList = () => { problemList = null; };
const getAllProblem = async (req, res) => {
  try {
    if (problemList && Date.now() - problemList.at < 30000) return res.json(problemList.items);
    const [problems, counts] = await Promise.all([
      Problem.find({}).select('_id title difficulty tags companies').lean(),
      Submission.aggregate([{ $match: { status: { $in: ['accepted', 'wrong', 'error'] } } }, { $group: { _id: '$problemId', total: { $sum: 1 }, accepted: { $sum: { $cond: [{ $eq: ['$status', 'accepted'] }, 1, 0] } } } }]),
    ]);
    const lookup = new Map(counts.map(row => [String(row._id), row]));
    const items = problems.map(problem => ({ ...problem, totalSubmissions: lookup.get(String(problem._id))?.total || 0, acceptedSubmissions: lookup.get(String(problem._id))?.accepted || 0 }));
    problemList = { at: Date.now(), items };
    res.json(items);
  } catch { res.status(500).json({ message: 'Unable to load problems.' }); }
};
const solvedAllProblembyUser = async (req, res) => {
  try {
    const ids = await Submission.distinct('problemId', { userId: req.result._id, status: 'accepted' });
    res.json(await Problem.find({ _id: { $in: ids } }).select('_id title difficulty tags'));
  } catch { res.status(500).json({ message: 'Unable to load solved problems.' }); }
};

// const submittedProblem = async(req,res)=>{
//   try{
//     const userId = req.result._id;
//     const problemId = req.params.pid;

//    const ans=await Submission.find({user,problemId});
//    if(ans.length==0)
//     res.status(200).send("No Submission is Present");
//    res.status(200).send(ans);
//   }
//   catch(err){
//     res.status(500).send("Internal Server Error");
//   }
// }

const submittedProblem = async (req, res) => {
  try {
    const userId = req.result._id;
    const problemId = req.params.pid;

    const ans = await Submission.find({
      userId: userId,
      problemId: problemId
    }).sort({ createdAt: -1 });

    res.status(200).json(ans);

  } catch (err) {
    console.log(err);  // very important for debugging
    res.status(500).send("Internal Server Error");
  }
};

const validIds = ids => [...new Set(ids.filter(id => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id)))];
const getSavedProblems = (req, res) => res.json((req.result.savedProblems || []).map(String));
const saveProblem = async (req, res) => {
  try {
    const [id] = validIds([req.params.id]);
    if (!id || typeof req.body?.saved !== 'boolean') return res.status(400).json({ message: 'Choose a problem to save.' });
    if (req.body.saved && !await Problem.exists({ _id: id })) return res.status(404).json({ message: 'Problem not found.' });
    await User.updateOne({ _id: req.result._id }, req.body.saved ? { $addToSet: { savedProblems: id } } : { $pull: { savedProblems: id } });
    res.json({ saved: req.body.saved });
  } catch { res.status(500).json({ message: 'Unable to update saved problems.' }); }
};
// Moves problems saved by the older browser-only version into the account.
const importSavedProblems = async (req, res) => {
  try {
    if (!Array.isArray(req.body?.ids) || req.body.ids.length > 1000) return res.status(400).json({ message: 'Invalid saved problems.' });
    const existing = await Problem.find({ _id: { $in: validIds(req.body.ids) } }).select('_id').lean();
    const user = await User.findByIdAndUpdate(req.result._id, { $addToSet: { savedProblems: { $each: existing.map(item => item._id) } } }, { new: true }).select('savedProblems').lean();
    res.json((user?.savedProblems || []).map(String));
  } catch { res.status(500).json({ message: 'Unable to import saved problems.' }); }
};

module.exports = {
  getSavedProblems,
  saveProblem,
  importSavedProblems,
  createProblem,
  updateProblem,
  deleteproblem,
  getProblemById,
  getAllProblem,
  solvedAllProblembyUser,
  submittedProblem
};
 




