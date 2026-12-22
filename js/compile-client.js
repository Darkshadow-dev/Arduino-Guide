/* Long-running Arduino builds use short HTTP requests and a job status. */
(function(root){
"use strict";
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function jsonRequest(url,options){
 let response;
 try{response=await fetch(url,options);}catch(_error){throw Error("The build service could not be reached. It may be starting or redeploying.");}
 const content=await response.text();let data;
 try{data=JSON.parse(content);}catch(_error){throw Error("The build service returned HTTP "+response.status+". Check the Render deployment.");}
 if(!response.ok)throw Error(data.error||data.output||"Build service returned HTTP "+response.status+".");
 return data;
}
async function run(api,payload,onStatus=()=>{}){
 onStatus("Connecting to the compiler…");
 const started=await jsonRequest(api+"/compile-jobs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
 if(!started.job_id)throw Error("The build service did not return a job ID. Redeploy the API.");
 const deadline=Date.now()+15*60*1000;let failures=0;
 while(Date.now()<deadline){
  await sleep(2000);let job;
  try{job=await jsonRequest(api+"/compile-jobs/"+encodeURIComponent(started.job_id));failures=0;}
  catch(error){if(++failures>=4)throw error;onStatus("Reconnecting to the compiler…");continue;}
  if(job.status==="done"||job.status==="error")return job.result||{success:false,output:"Empty build result."};
  onStatus(job.status==="queued"?"Waiting for the compiler…":"Compiling on the build server…");
 }
 throw Error("The build timed out. Try again later.");
}
root.GuideCompile={run};
})(window);
