

(function(){

"use strict";
/* ACCOUNT SESSION PROTECTION */

{
    const accountStorage =
        window.SunflowerAccountStorage;

    if (
        !accountStorage ||
        !accountStorage.hasValidSession()
    ) {
        document.body.style.display = "none";

        window.location.replace("login.html");

        throw new Error(
            "Valid account session required."
        );
    }
}
/* SYSTEM CONFIGURATION */

const assessmentKey="sunflowerHarvestHistory";
const yieldKey="sunflowerYieldHistory";
const inventoryKey="sunflowerSeedInventory";
const plantingKey="sunflowerPlantingPlans";
const activePlanKey="sunflowerActivePlantingPlanId";

let connectedPlan=null;
let currentAssessment=null;
let currentYield=null;
let currentQuality=null;
let appliedQuality=null;
let connectedWeather=null;
let connectedDisease=null;
let connectedWatering=null;
let connectedSoil=null;

const varieties={
mammoth:"Mammoth Sunflower",
teddy:"Teddy Bear Sunflower",
sunspot:"Sunspot Sunflower",
velvet:"Velvet Queen Sunflower",
autumn:"Autumn Beauty Sunflower",
procut:"ProCut Orange Sunflower",
other:"Other Variety"
};

const statuses={
ready:"Likely Ready for Harvest",
approaching:"Approaching Harvest Stage",
warning:"Harvest Quality Warning",
inspection:"Further Inspection Required",
"not-ready":"Not Ready for Harvest"
};

const get=id=>document.getElementById(id);

const text=(id,value)=>{
get(id).textContent=value;
};

function uniqueId(){
return Date.now().toString(36)+
Math.random().toString(36).slice(2,10);
}

function formatNumber(value){
if(value===null||value===undefined||value==="")return "--";
const n=Number(value);
return Number.isFinite(n)?
n.toLocaleString("en-MY",{maximumFractionDigits:3}):"--";
}

function today(){
const d=new Date();
return d.getFullYear()+"-"+
String(d.getMonth()+1).padStart(2,"0")+"-"+
String(d.getDate()).padStart(2,"0");
}

function now(){
return new Date().toISOString();
}

function roundWeight(value){
return Math.round(value*1000)/1000;
}

function normalize(value){
return String(value||"").trim().toLowerCase();
}

function notify(title,message,icon="success"){
if(typeof Swal!=="undefined"){
Swal.fire({
titleText:title,text:message,icon,
background:"#1e293b",color:"#fff",
confirmButtonColor:"#ca8a04"
});
}else{
alert(title+"\n"+message);
}
}

async function confirmAction(title,message){
if(typeof Swal!=="undefined"){
const result=await Swal.fire({
titleText:title,text:message,icon:"warning",
showCancelButton:true,confirmButtonText:"Confirm",
background:"#1e293b",color:"#fff",
confirmButtonColor:"#ca8a04"
});
return result.isConfirmed;
}
return confirm(message);
}

/* LOCAL STORAGE */

function readStorage(key){
try{
const data=JSON.parse(localStorage.getItem(key)||"[]");
return Array.isArray(data)?
data.filter(r=>r&&typeof r==="object"&&!Array.isArray(r)):[];
}catch{
return [];
}
}

function writeStorage(key,data){
try{
localStorage.setItem(key,JSON.stringify(data));
return true;
}catch{
notify("Storage Error","Unable to save your records.","error");
return false;
}
}

function sumField(records,field){
return records.reduce((total,r)=>{
const n=Number(r[field]);
return total+(Number.isFinite(n)&&n>=0?n:0);
},0);
}

function recordDate(record){
return record.createdAt||record.retrievedAt||
record.savedAt||record.date||"Unknown date";
}

function recordPlanId(record){
return record.plantingPlanId||record.planId||null;
}

function addRecord(key,record){
const records=readStorage(key);
if(record.id&&records.some(r=>r.id===record.id)){
notify("Already Saved","This record has already been saved.","info");
return false;
}
records.unshift(record);
return writeStorage(key,records);
}

function recordMatches(a,b){
if(a.id&&b.id)return String(a.id)===String(b.id);
return JSON.stringify(a)===JSON.stringify(b);
}

async function deleteRecord(key,record,refresh){
if(!await confirmAction("Delete Record?","This saved record will be removed."))return;
const records=readStorage(key);
const index=records.findIndex(r=>recordMatches(r,record));
if(index<0){
refresh();
return;
}
records.splice(index,1);
if(writeStorage(key,records)){
refresh();
notify("Record Deleted","The selected record was removed.");
}
}

async function clearRecords(key,refresh){
if(!readStorage(key).length)return;
if(!await confirmAction("Clear History?","All records in this history will be removed."))return;
if(writeStorage(key,[])){
refresh();
notify("History Cleared","Saved history has been removed.");
}
}

/* VARIETY OPTIONS */

function setupVarieties(){
["variety","inventoryVariety"].forEach(id=>{
const select=get(id);
select.replaceChildren();
Object.values(varieties).forEach(name=>{
const option=document.createElement("option");
option.value=name;
option.textContent=name;
select.appendChild(option);
});
});
}

function planVariety(plan){
return varieties[plan.varietyId]||
Object.values(varieties).find(v=>v===plan.variety)||
varieties.other;
}

/* PLANTING PLAN CONNECTION */

function getPlans(){
return readStorage(plantingKey).filter(p=>p.id&&p.planName);
}

function selectedPlan(){
return getPlans().find(p=>
String(p.id)===get("planSelect").value)||null;
}

function planName(plan){
return plan.planName||"Unnamed Plan";
}

function planArea(plan){
return plan.areaName||plan.planName||"Unknown Area";
}

function planMetadata(){
if(!connectedPlan)return {
plantingPlanId:null,
planId:null,
plantingPlanName:"",
planName:"",
areaName:"",
varietyId:null
};

return {
plantingPlanId:String(connectedPlan.id),
planId:String(connectedPlan.id),
plantingPlanName:planName(connectedPlan),
planName:planName(connectedPlan),
areaName:planArea(connectedPlan),
varietyId:connectedPlan.varietyId||null,
plantingDate:connectedPlan.plantingDate||"",
plantCapacity:connectedPlan.capacity??null,
plantingArea:connectedPlan.usableArea??null
};
}

function refreshPlans(){
const select=get("planSelect");
const previous=select.value;
const plans=getPlans();

let active="";

try{
active=localStorage.getItem(activePlanKey)||"";
}catch{}

const query=new URLSearchParams(location.search);
const requested=query.get("planId")||
query.get("plan")||query.get("plantingPlanId")||"";

select.replaceChildren();

const placeholder=document.createElement("option");
placeholder.value="";
placeholder.textContent="Select a saved planting plan";
select.appendChild(placeholder);

plans.forEach(plan=>{
const option=document.createElement("option");
option.value=String(plan.id);
option.textContent=planName(plan)+" | "+(plan.variety||"Unknown");
select.appendChild(option);
});

const preferred=previous||
(connectedPlan?String(connectedPlan.id):"")||
requested||active;

if(plans.some(p=>String(p.id)===preferred)){
select.value=preferred;
}else if(plans.length){
select.value=String(plans[0].id);
}

text("planCount",plans.length);

if(connectedPlan&&!plans.some(p=>
String(p.id)===String(connectedPlan.id))){
disconnectPlan(false);
}

displayPlanPreview();
updateConnectedData();
}

function displayPlanPreview(){
const plan=selectedPlan();
get("importPlanButton").disabled=!plan;

if(!plan){
text("plantingPlanInfo",
"No saved planting plan selected. Create a plan in Smart Planting Planner.");
return;
}

text("plantingPlanInfo",
"Plan: "+planName(plan)+
" | Area: "+planArea(plan)+
" | Variety: "+(plan.variety||"Unknown")+
" | Planned capacity: "+formatNumber(plan.capacity)+" plants"+
" | Usable area: "+formatNumber(plan.usableArea)+" m²"+
" | Planting date: "+(plan.plantingDate||"Unavailable"));
}

function matchingRecord(key){
if(!connectedPlan)return null;

const records=readStorage(key);

const exact=records.find(r=>
recordPlanId(r)&&
String(recordPlanId(r))===String(connectedPlan.id));

if(exact)return {record:exact,match:"Planting plan ID"};

const names=[
normalize(planName(connectedPlan)),
normalize(planArea(connectedPlan))
].filter(Boolean);

const legacy=records.find(r=>{
if(recordPlanId(r))return false;
const area=normalize(r.areaName||r.area||r.batchName||r.location);
return area&&names.includes(area);
});

return legacy?{record:legacy,match:"Area name only"}:null;
}

function sourceDescription(context){
if(!context)return "";
return " | Saved: "+recordDate(context.record)+
" | Match: "+context.match;
}

function weatherFresh(record){
const stamp=record.retrievedAt||record.createdAt;
const time=Date.parse(stamp||"");
const age=Date.now()-time;
return Number.isFinite(time)&&age>=0&&age<=3600000;
}

function updateConnectedData(){

connectedWeather=matchingRecord("sunflowerWeatherHistory");
connectedDisease=matchingRecord("sunflowerDiseaseHistory");
connectedWatering=matchingRecord("sunflowerWateringAssessments");
connectedSoil=matchingRecord("sunflowerSoilHistory");

if(!connectedPlan){

text("connectionStatus","Manual harvest mode");
get("connectionStatus").className="small";
text("weatherContext","No connected weather information.");
text("diseaseContext","No connected disease information.");
text("wateringContext","No connected watering information.");
text("soilContext","No connected soil information.");
text("yieldPlanInfo","Manual mode. Enter actual harvestable flower heads.");
text("inventoryPlanInfo","Manual inventory registration.");
text("linkedCount","0");
get("disconnectPlan").disabled=true;
return;
}

get("disconnectPlan").disabled=false;

text("connectionStatus","Connected to "+planName(connectedPlan));
get("connectionStatus").className="connected";

text("yieldPlanInfo",
"Connected plan: "+planName(connectedPlan)+
" | Planned capacity: "+formatNumber(connectedPlan.capacity)+
" plants. Enter actual harvestable heads independently.");

text("inventoryPlanInfo",
"New seed batches will be linked to "+planName(connectedPlan)+
". Enter actual collected weight.");

if(connectedWeather){
const r=connectedWeather.record;

text("weatherContext",
(r.location||"Unknown location")+" | "+
(r.status||"Unknown risk")+
" | Rain probability: "+formatNumber(r.rainProbability)+"%"+
sourceDescription(connectedWeather)+
(weatherFresh(r)?
" | Verify forecast and location before harvesting.":
" | Weather record may be outdated. Refresh Weather Advisory."));
}else{
text("weatherContext","No matching weather assessment. Open Weather Advisory to save one.");
}

if(connectedDisease){
const r=connectedDisease.record;
text("diseaseContext",
(r.diagnosis||"Disease assessment")+" | Risk: "+
(r.risk||"Unknown")+sourceDescription(connectedDisease)+
". Confirm actual crop conditions.");
}else{
text("diseaseContext","No matching pest or disease assessment.");
}

if(connectedWatering){
const r=connectedWatering.record;
text("wateringContext",
(r.status||"Watering assessment")+" | "+
(r.advice||"Review current watering needs.")+
sourceDescription(connectedWatering));
}else{
text("wateringContext","No matching watering assessment.");
}

if(connectedSoil){
const r=connectedSoil.record;
text("soilContext",
(r.status||"Soil assessment")+
" | Soil score: "+formatNumber(r.score)+
"% | pH: "+formatNumber(r.ph)+
sourceDescription(connectedSoil));
}else{
text("soilContext","No matching soil assessment.");
}

const linked=[
...readStorage(assessmentKey),
...readStorage(yieldKey),
...readStorage(inventoryKey)
].filter(r=>String(recordPlanId(r)||"")===String(connectedPlan.id));

text("linkedCount",linked.length);

}

function resetAllResults(){
resetAssessment();
resetYield();
resetDateResults();
resetQuality();
}

function clearInventoryQuality(){
appliedQuality=null;
get("inventoryCondition").value="unverified";
}

get("planSelect").addEventListener("change",displayPlanPreview);
function applyPlantingPlan(plan, showMessage = true) {

    if (!plan) return;

    connectedPlan = plan;

    get("readinessForm").reset();
    get("yieldForm").reset();
    get("dateForm").reset();
    get("qualityForm").reset();
    get("inventoryForm").reset();

    get("planSelect").value = String(plan.id);

    get("batchName").value =
        planName(plan).slice(0, 100);

    get("variety").value = planVariety(plan);

    get("inventoryVariety").value =
        planVariety(plan);

    get("inventoryName").value =
        (planName(plan) + " - Seed Batch").slice(0, 100);

    get("plantingDate").value =
        plan.plantingDate || "";

    get("collectionDate").value = today();

    /* Require real observed values after import */

    get("inspectedHeads").value = "";
    get("flowerCount").value = "";
    get("collectedWeight").value = "";
    get("minDays").value = "";
    get("maxDays").value = "";

    clearInventoryQuality();
    resetAllResults();

    try {

        localStorage.setItem(
            activePlanKey,
            String(plan.id)
        );

    } catch {}

    displayPlanPreview();
    updateConnectedData();
    displayAll();

    if (showMessage) {

        notify(
            "Planting Plan Connected",
            "Plan details imported. Enter actual flower head counts, seed maturity days and measured weight."
        );

    }

}

get("importPlanButton").addEventListener(
    "click", async function () {

        const plan = selectedPlan();

        if (!plan) return;

        if (!await confirmAction(
            "Connect Planting Plan?",
            "Connect " + planName(plan) +
            " and replace imported form details? Existing saved records will not be changed."
        )) return;

        const current = selectedPlan();

        if (
            !current ||
            JSON.stringify(current) !== JSON.stringify(plan)
        ) {

            notify(
                "Plan Changed",
                "Please select and connect the planting plan again.",
                "warning"
            );

            return;

        }

        applyPlantingPlan(current);

    }
);

function importActivePlantingPlan() {

    const query = new URLSearchParams(location.search);

    const requested =
        query.get("planId") ||
        query.get("plan") ||
        query.get("plantingPlanId");

    let activeId = "";

    try {

        activeId =
            localStorage.getItem(activePlanKey) || "";

    } catch {}

    const selectedId = requested || activeId;

    if (!selectedId) return;

    const plan = getPlans().find(p =>
        String(p.id) === String(selectedId)
    );

    if (plan) {

        applyPlantingPlan(plan, false);

    }

}

function disconnectPlan(showMessage=true){

connectedPlan=null;
connectedWeather=null;
connectedDisease=null;
connectedWatering=null;
connectedSoil=null;

resetAllResults();
clearInventoryQuality();
updateConnectedData();
displayAll();

if(showMessage){
notify("Plan Disconnected",
"Manual mode is active. Verify any remaining form values before saving.","info");
}

}

get("disconnectPlan").addEventListener("click",async()=>{
if(await confirmAction("Disconnect Plan?",
"New records will no longer be linked to this planting plan.")){
disconnectPlan();
}
});

get("refreshPlans").addEventListener("click",()=>{
refreshPlans();
resetAssessment();
displayAll();
notify("Data Refreshed","Connected cultivation records have been refreshed.");
});

/* PREVENT INCORRECT PLAN ASSOCIATION */

get("batchName").addEventListener("input",()=>{
if(connectedPlan&&
normalize(get("batchName").value)!==normalize(planName(connectedPlan))){
disconnectPlan(false);
}
});

["variety","inventoryVariety"].forEach(id=>{
get(id).addEventListener("change",()=>{
if(connectedPlan&&get(id).value!==planVariety(connectedPlan)){
disconnectPlan(false);
}
});
});

/* OVERVIEW */

function assessmentColor(status){
if(status===statuses.ready)return "#22c55e";
if(status===statuses.approaching||status===statuses.inspection)return "#facc15";
if(status===statuses.warning||status===statuses["not-ready"])return "#ef4444";
return "#94a3b8";
}

function updateOverview(){

const assessments=readStorage(assessmentKey);
const yields=readStorage(yieldKey);
const inventory=readStorage(inventoryKey);
const latest=assessments[0];

text("overviewAssessments",formatNumber(assessments.length));

text("overviewReadiness",latest?
formatNumber(latest.score)+"%":"--%");

text("overviewReadinessStatus",latest?
latest.status:"No assessment available");

get("overviewReadiness").style.color=latest?
assessmentColor(latest.status):"#facc15";

text("overviewYield",yields.length?
formatNumber(yields[0].totalWeight)+" kg":"-- kg");

text("overviewStock",
formatNumber(sumField(inventory,"remaining"))+" kg");

text("overviewBatches",inventory.length+" recorded seed batches");

}

/* HARVEST READINESS */

function selectedConditions(){
return Array.from(get("readinessForm")
.querySelectorAll('input[type="checkbox"]:checked'))
.map(input=>input.value);
}

function updateConditionCounter(){
text("conditionCounter",
selectedConditions().length+" of 5 maturity indicators selected");
}

function buildHarvestAdvisory(){

const advice=[];

if(connectedWeather){

const r=connectedWeather.record;

if(!weatherFresh(r)){
advice.push("Refresh outdated weather information before harvest.");
}else if(String(r.status).toUpperCase().includes("HIGH")){
advice.push("High weather risk was recorded. Check current weather and postpone outdoor work during hazardous conditions.");
}else if(Number(r.rainProbability)>=70){
advice.push("Rain is likely in the saved forecast. Prepare a protected drying area.");
}else{
advice.push("Verify current weather before choosing a harvest time.");
}

}

if(connectedDisease){
const r=connectedDisease.record;
if(/high|severe/i.test(String(r.risk)+" "+String(r.severity))){
advice.push("A significant pest or disease concern was recorded. Inspect heads and separate affected material.");
}
}

if(!advice.length){
advice.push("Inspect current crop conditions and weather before harvesting.");
}

return advice.join(" ");

}

get("readinessForm").addEventListener("submit",function(event){

event.preventDefault();

if(!this.checkValidity())return;

const batchName=get("batchName").value.trim();
const variety=get("variety").value;
const inspectedHeads=Number(get("inspectedHeads").value);
const damage=get("damage").value;
const conditions=selectedConditions();

if(!batchName){
notify("Invalid Batch","Enter a planting batch name.","error");
return;
}

let score=conditions.length*20;
let status,advice,action;

if(damage==="yes"){
score=Math.min(score,40);
status=statuses.warning;
advice="Mold or rot has been reported. Separate affected heads and inspect the remaining crop.";
action="Do not mix affected seeds with healthy seed batches.";
}else if(damage==="unknown"){
score=Math.min(score,60);
status=statuses.inspection;
advice="Inspect flower heads for mold, rot and moisture before proceeding.";
action="Complete a more detailed harvest inspection.";
}else if(score===100){
status=statuses.ready;
advice="All five maturity indicators are present. Inspected heads may be ready for seed harvesting.";
action="Confirm seed maturity and moisture before harvesting.";
}else if(score>=60){
status=statuses.approaching;
advice="Several maturity indicators are present. Further development or drying may be required.";
action="Continue monitoring and repeat the assessment.";
}else{
status=statuses["not-ready"];
advice="Inspected heads do not show enough maturity indicators.";
action="Allow further development and inspect again.";
}

const color=assessmentColor(status);
const contextAdvice=buildHarvestAdvisory();

text("readinessScore",score+"%");
get("readinessScore").style.color=color;
get("scoreCircle").style.background=
"conic-gradient("+color+" "+score+"%,#334155 "+score+"%)";

text("readinessStatus",status);
get("readinessStatus").style.color=color;
text("harvestAdvice",advice);
text("nextAction",action);
text("harvestContextAdvice",contextAdvice);

currentAssessment={
id:uniqueId(),
...planMetadata(),
batchName,
variety,
inspectedHeads,
conditions,
damage,
score,
status,
advice,
action,
contextAdvice,
weatherContext:connectedWeather,
diseaseContext:connectedDisease,
wateringContext:connectedWatering,
soilContext:connectedSoil,
createdAt:now(),
date:new Date().toLocaleString()
};

get("saveAssessment").disabled=false;

if(damage==="yes"){
notify("Harvest Quality Warning",
"Separate affected flower heads from healthy batches.","warning");
}

});

function resetAssessment(){

currentAssessment=null;
text("readinessScore","--%");
get("readinessScore").style.color="#facc15";
get("scoreCircle").style.background="#334155";
text("readinessStatus","Waiting for Assessment");
get("readinessStatus").style.color="#fff";
text("harvestAdvice","Complete the harvest assessment.");
text("nextAction","Not analyzed yet.");
text("harvestContextAdvice","Complete a new assessment.");
get("saveAssessment").disabled=true;
updateConditionCounter();

}

get("readinessForm").addEventListener("input",resetAssessment);

get("readinessForm").addEventListener("reset",()=>{
setTimeout(()=>{
if(connectedPlan){
get("batchName").value=planName(connectedPlan).slice(0,100);
get("variety").value=planVariety(connectedPlan);
get("inspectedHeads").value="";
}
resetAssessment();
},0);
});

get("saveAssessment").addEventListener("click",()=>{
if(!currentAssessment)return;
if(addRecord(assessmentKey,currentAssessment)){
get("saveAssessment").disabled=true;
displayAll();
notify("Assessment Saved",
"Harvest assessment saved successfully.");
}
});

/* HARVEST DATE */

function addDays(dateString,days){
const d=new Date(dateString+"T12:00:00");
d.setDate(d.getDate()+days);
return d;
}

function formatDate(date){
return date.toLocaleDateString("en-GB",{
day:"numeric",month:"short",year:"numeric"
});
}

get("dateForm").addEventListener("submit",function(event){

event.preventDefault();

const date=get("plantingDate").value;
const minDays=Number(get("minDays").value);
const maxDays=Number(get("maxDays").value);

if(!this.checkValidity()||maxDays<minDays){
notify("Invalid Maturity Period",
"Maximum days must be equal to or greater than minimum days.","error");
return;
}

const start=addDays(date,minDays);
const end=addDays(date,maxDays);
const current=new Date(today()+"T12:00:00");

text("harvestStart",formatDate(start));
text("harvestEnd",formatDate(end));

text("dateAdvice",
"Estimated seed harvest window: "+minDays+" to "+maxDays+
" days after planting. Confirm actual maturity using the Harvest Readiness Checker.");

if(current<start){
const days=Math.round((start-current)/86400000);
text("timelineStatus",days+" day(s) until the estimated harvest window.");
get("timelineStatus").style.color="#facc15";
}else if(current<=end){
text("timelineStatus","Currently within the estimated harvest window. Inspect actual maturity.");
get("timelineStatus").style.color="#22c55e";
}else{
text("timelineStatus","Estimated harvest window has passed. Review actual crop conditions.");
get("timelineStatus").style.color="#facc15";
}

});

function resetDateResults(){
text("harvestStart","--");
text("harvestEnd","--");
text("dateAdvice","Enter planting date and seed maturity period.");
text("timelineStatus","Waiting for calculation.");
get("timelineStatus").style.color="#fff";
}

get("dateForm").addEventListener("input",resetDateResults);

get("dateForm").addEventListener("reset",()=>{
setTimeout(()=>{
get("plantingDate").value=connectedPlan?
connectedPlan.plantingDate||"":today();
resetDateResults();
},0);
});

/* YIELD CALCULATOR */

get("yieldForm").addEventListener("submit",function(event){

event.preventDefault();

if(!this.checkValidity())return;

const flowerCount=Number(get("flowerCount").value);
const averageSeeds=Number(get("averageSeeds").value);
const usableRate=Number(get("usableRate").value);
const seedWeight=Number(get("seedWeight").value);

const totalSeeds=flowerCount*averageSeeds;
const usableSeeds=Math.floor(totalSeeds*usableRate/100);
const rejectedSeeds=totalSeeds-usableSeeds;
const totalWeight=usableSeeds*seedWeight/100/1000;
const ratio=usableSeeds/totalSeeds*100;

text("totalSeeds",formatNumber(totalSeeds));
text("usableSeeds",formatNumber(usableSeeds));
text("rejectedSeeds",formatNumber(rejectedSeeds));
text("totalWeight",formatNumber(totalWeight)+" kg");

get("yieldProgress").style.width=ratio+"%";
get("yieldProgress").style.background="#22c55e";

text("yieldRatio",formatNumber(ratio)+"% estimated usable seeds");

let advice="Approximately "+formatNumber(usableSeeds)+
" usable seeds may be collected from "+
formatNumber(flowerCount)+" flower heads. Estimated weight: "+
formatNumber(totalWeight)+" kg. Record actual harvested weight separately.";

if(connectedPlan&&flowerCount>Number(connectedPlan.capacity)){
advice+=" Entered flower head count exceeds planned plant capacity. Verify the actual count; some varieties produce multiple heads.";
}

text("yieldAdvice",advice);

currentYield={
id:uniqueId(),
...planMetadata(),
batchName:connectedPlan?planName(connectedPlan):"",
variety:connectedPlan?connectedPlan.variety:"",
flowerCount,
averageSeeds,
usableRate,
seedWeight,
totalSeeds,
usableSeeds,
rejectedSeeds,
totalWeight,
advice,
createdAt:now(),
date:new Date().toLocaleString()
};

get("saveYield").disabled=false;

});

function resetYield(){
currentYield=null;
text("totalSeeds","--");
text("usableSeeds","--");
text("rejectedSeeds","--");
text("totalWeight","-- kg");
get("yieldProgress").style.width="0%";
text("yieldRatio","--%");
text("yieldAdvice","Complete the calculator to estimate seed production.");
get("saveYield").disabled=true;
}

get("yieldForm").addEventListener("input",resetYield);

get("yieldForm").addEventListener("reset",()=>{
setTimeout(()=>{
if(connectedPlan)get("flowerCount").value="";
resetYield();
},0);
});

get("saveYield").addEventListener("click",()=>{
if(!currentYield)return;
if(addRecord(yieldKey,currentYield)){
get("saveYield").disabled=true;
displayAll();
notify("Yield Estimation Saved",
"Estimated yield saved without changing actual seed inventory.");
}
});

/* SEED QUALITY */

get("qualityForm").addEventListener("submit",function(event){

event.preventDefault();
if(!this.checkValidity())return;

const sample=Number(get("sampleSize").value);
const healthy=Number(get("healthySeeds").value);
const condition=get("seedCondition").value;
const mold=get("seedMold").value;

if(healthy>sample){
notify("Invalid Seed Count",
"Healthy seeds cannot exceed total inspected seeds.","error");
return;
}

const ratio=healthy/sample*100;
let status,advice,color,inventoryCondition;

if(mold==="yes"){
status="Contamination Warning";
color="#ef4444";
inventoryCondition="inspection";
advice="Separate affected seeds. Do not mix moldy seeds with healthy batches or use them for consumption.";
}else if(condition!=="dry"||mold==="unknown"){
status="Further Inspection Required";
color="#facc15";
inventoryCondition=mold==="unknown"||condition==="unknown"?
"inspection":"drying";
advice="Confirm seed moisture and inspect for contamination before sealed storage.";
}else if(ratio>=90){
status="Good Visual Quality";
color="#22c55e";
inventoryCondition="dry";
advice="Most inspected seeds appear healthy. Confirm moisture and conduct germination testing.";
}else if(ratio>=70){
status="Moderate Visual Quality";
color="#facc15";
inventoryCondition="inspection";
advice="Sort damaged seeds and inspect the remaining batch before storage.";
}else{
status="Poor Visual Quality";
color="#ef4444";
inventoryCondition="inspection";
advice="A substantial portion appears unsuitable. Sort the batch and investigate the cause.";
}

text("qualityScore",Math.round(ratio)+"%");
get("qualityScore").style.color=color;
get("qualityProgress").style.width=ratio+"%";
get("qualityProgress").style.background=color;
text("qualityStatus",status);
get("qualityStatus").style.color=color;
text("healthyResult",formatNumber(healthy));
text("damagedResult",formatNumber(sample-healthy));
text("storageAdvice",advice);

currentQuality={
id:uniqueId(),
...planMetadata(),
sampleSize:sample,
healthySeeds:healthy,
otherSeeds:sample-healthy,
score:Math.round(ratio),
condition,
mold,
status,
advice,
inventoryCondition,
createdAt:now()
};

get("applyQuality").disabled=false;

if(mold==="yes"){
notify("Seed Contamination Warning",
"Keep affected seeds separate from healthy seed batches.","warning");
}

});

function resetQuality(){
currentQuality=null;
appliedQuality=null;
text("qualityScore","--%");
get("qualityScore").style.color="#facc15";
get("qualityProgress").style.width="0%";
text("qualityStatus","Not Analyzed");
get("qualityStatus").style.color="#fff";
text("healthyResult","--");
text("damagedResult","--");
text("storageAdvice","Complete the quality assessment.");
get("applyQuality").disabled=true;
}

get("qualityForm").addEventListener("input",()=>{
resetQuality();
clearInventoryQuality();
});

get("qualityForm").addEventListener("reset",()=>{
resetQuality();
clearInventoryQuality();
});

get("applyQuality").addEventListener("click", async () => {

    const quality = currentQuality;

    if (!quality) return;

    if (!await confirmAction(
        "Apply Seed Condition?",
        "Confirm that the inspected seeds belong to the same batch being registered."
    )) return;

    if (currentQuality !== quality) {

        notify(
            "Quality Assessment Changed",
            "Please complete or apply the quality assessment again.",
            "warning"
        );

        return;
    }

    appliedQuality = { ...quality };

    get("inventoryCondition").value =
        quality.inventoryCondition;

    notify(
        "Condition Applied",
        "Visual seed condition transferred to the inventory form. Enter actual collected weight."
    );

    get("inventoryForm").scrollIntoView({
        behavior: "smooth"
    });

});

["inventoryName","inventoryVariety","inventoryCondition"].forEach(id=>{
get(id).addEventListener("input",()=>{
appliedQuality=null;
});
});

/* SEED INVENTORY REGISTRATION */

get("inventoryForm").addEventListener("submit",function(event){

event.preventDefault();

const name=get("inventoryName").value.trim();
const variety=get("inventoryVariety").value;
const collectionDate=get("collectionDate").value;
const weight=Number(get("collectedWeight").value);
const location=get("storageLocation").value.trim();
const condition=get("inventoryCondition").value;
const notes=get("notes").value.trim();

if(!this.checkValidity()||!name||!location||
collectionDate>today()||!Number.isFinite(weight)||weight<=0){
notify("Invalid Batch Details",
"Enter valid batch details and a collection date that is not in the future.","error");
return;
}

const batch={
id:uniqueId(),
...planMetadata(),
name,
variety,
collectionDate,
weight:roundWeight(weight),
remaining:roundWeight(weight),
location,
condition,
notes,
qualityAssessment:appliedQuality,
movements:[],
createdAt:now(),
date:new Date().toLocaleString()
};

if(addRecord(inventoryKey,batch)){
this.reset();
appliedQuality=null;
displayAll();
notify("Seed Batch Added",
"Actual collected seeds have been registered in inventory.");
}

});

get("inventoryForm").addEventListener("reset",()=>{
setTimeout(()=>{
appliedQuality=null;
get("collectionDate").value=today();
get("collectionDate").max=today();

if(connectedPlan){
get("inventoryVariety").value=planVariety(connectedPlan);
get("inventoryName").value=(planName(connectedPlan)+" - Seed Batch").slice(0,100);
}
},0);
});

/* RECORD COMPONENTS */

function createRecord(title,details){

const item=document.createElement("div");
item.className="history-item";

const heading=document.createElement("strong");
heading.textContent=title;
item.appendChild(heading);

details.forEach(detail=>{
const line=document.createElement("div");
line.textContent=detail;
item.appendChild(line);
});

return item;

}

function createButton(label,className,action){
const button=document.createElement("button");
button.type="button";
button.textContent=label;
button.className=className||"";
button.addEventListener("click",action);
return button;
}

function conditionLabel(value){
return {
unverified:"Not Yet Verified",
dry:"Appears Dry",
drying:"Requires Further Drying",
inspection:"Requires Further Inspection"
}[value]||"Not Recorded";
}

function linkedLabel(record){
return record.plantingPlanName||
record.planName||
(recordPlanId(record)?"Linked planting plan":"Manual / unlinked record");
}

function matchesScope(record,scope){
if(scope==="all")return true;
if(scope==="manual")return !recordPlanId(record);
return !!connectedPlan&&
String(recordPlanId(record)||"")===String(connectedPlan.id);
}

function stockStatus(batch){
const remaining=Number(batch.remaining);
const original=Number(batch.weight);

if(!Number.isFinite(remaining)||remaining<=0)return "empty";
if(original>0&&remaining/original<=0.2)return "low";
return "available";
}

/* STOCK DEDUCTION */

async function deductStock(batch,quantity,reason){

const amount=Number(quantity);

if(!Number.isFinite(amount)||amount<0.001||
Math.abs(amount*1000-Math.round(amount*1000))>0.00001){
notify("Invalid Quantity",
"Enter a positive quantity with up to three decimal places.","error");
return;
}

if(!await confirmAction("Deduct Seed Stock?",
"Deduct "+formatNumber(amount)+" kg from "+batch.name+" for "+reason+"?"))return;

const inventory=readStorage(inventoryKey);
const index=inventory.findIndex(r=>recordMatches(r,batch));

if(index<0){
notify("Batch Not Found","Refresh your inventory.","error");
displayInventory();
return;
}

const record=inventory[index];

if(!Number.isFinite(Number(record.remaining))||
amount>Number(record.remaining)){
notify("Insufficient Stock","Requested quantity exceeds available stock.","error");
displayInventory();
return;
}

record.remaining=roundWeight(Number(record.remaining)-amount);

if(!Array.isArray(record.movements))record.movements=[];

record.movements.unshift({
id:uniqueId(),
quantity:amount,
reason,
remaining:record.remaining,
createdAt:now(),
date:new Date().toLocaleString()
});

record.updatedAt=now();

if(writeStorage(inventoryKey,inventory)){
displayAll();
notify("Stock Updated","Seed stock deducted successfully.");
}

}

/* DISPLAY INVENTORY */

function displayInventory(){

const inventory=readStorage(inventoryKey);
const list=get("inventoryList");
const search=normalize(get("inventorySearch").value);
const filter=get("inventoryFilter").value;
const scope=get("inventoryScope").value;

list.replaceChildren();

const stock=sumField(inventory,"remaining");
const collected=sumField(inventory,"weight");

text("batchTotal",formatNumber(inventory.length));
text("stockTotal",formatNumber(stock)+" kg");
text("collectedTotal",formatNumber(collected)+" kg");
text("usedTotal",formatNumber(Math.max(0,collected-stock))+" kg");

const filtered=inventory.filter(batch=>{

const searchable=normalize([
batch.name,batch.variety,batch.location,
batch.plantingPlanName,batch.planName
].join(" "));

if(!searchable.includes(search)||!matchesScope(batch,scope))return false;
if(filter==="all")return true;
if(filter==="available")return Number(batch.remaining)>0;
return stockStatus(batch)===filter;

});

text("inventoryCount","Showing "+filtered.length+" of "+inventory.length+" seed batches");

if(!filtered.length){
list.textContent="No matching seed batches available.";
return;
}

filtered.forEach(batch=>{

const item=createRecord("📦 "+batch.name,[
"Planting Plan: "+linkedLabel(batch),
"Variety: "+batch.variety,
"Collection Date: "+batch.collectionDate,
"Original Weight: "+formatNumber(batch.weight)+" kg",
"Available Stock: "+formatNumber(batch.remaining)+" kg",
"Storage Location: "+batch.location,
"Seed Condition: "+conditionLabel(batch.condition),
"Notes: "+(batch.notes||"None")
]);

if(batch.qualityAssessment){
const quality=document.createElement("p");
quality.className="small";
quality.textContent="Linked visual quality: "+
batch.qualityAssessment.status+" ("+
formatNumber(batch.qualityAssessment.score)+"%).";
item.appendChild(quality);
}

const status=stockStatus(batch);
const badge=document.createElement("div");
badge.className="stock-label stock-"+status;
badge.textContent=status==="empty"?"OUT OF STOCK":
status==="low"?"LOW STOCK":"STOCK AVAILABLE";

const track=document.createElement("div");
track.className="stock-track";

const bar=document.createElement("div");
bar.className="stock-bar";

const percent=Number(batch.weight)>0?
Math.max(0,Math.min(100,Number(batch.remaining)/Number(batch.weight)*100)):0;

bar.style.width=percent+"%";
if(status==="low")bar.style.background="#facc15";

track.appendChild(bar);

const percentage=document.createElement("p");
percentage.className="small";
percentage.textContent=formatNumber(percent)+"% of original stock remaining";

item.append(badge,track,percentage);

const quantity=document.createElement("input");
quantity.type="number";
quantity.min="0.001";
quantity.max=String(batch.remaining);
quantity.step="0.001";
quantity.placeholder="Quantity to use (kg)";
quantity.setAttribute("aria-label","Quantity to deduct in kilograms");

const reason=document.createElement("select");
reason.style.marginTop="10px";

["Planting","Sale","Disposal","Other"].forEach(value=>{
const option=document.createElement("option");
option.value=value;
option.textContent=value;
reason.appendChild(option);
});

const deduct=createButton("Deduct Seed Stock","",()=>{
deductStock(batch,quantity.value,reason.value);
});

quantity.disabled=reason.disabled=deduct.disabled=status==="empty";

item.append(quantity,reason,deduct);

const movements=Array.isArray(batch.movements)?batch.movements:[];

const details=document.createElement("details");
details.style.marginTop="15px";

const summary=document.createElement("summary");
summary.textContent="Stock Movement History ("+movements.length+")";
details.appendChild(summary);

movements.forEach(m=>{
const line=document.createElement("div");
line.className="movement-item";
line.textContent=(m.date||m.createdAt||"Unknown date")+
" | "+(m.reason||"Stock deduction")+
" | "+formatNumber(m.quantity??m.amount)+" kg";
details.appendChild(line);
});

item.appendChild(details);

const remove=createButton("Delete Seed Batch","danger",async()=>{

if(!await confirmAction("Delete Seed Batch?",
"Deleting this batch removes its stock record and movement history. This does not represent a physical stock deduction."))return;

const records=readStorage(inventoryKey);
const index=records.findIndex(r=>recordMatches(r,batch));

if(index<0)return;

records.splice(index,1);

if(writeStorage(inventoryKey,records)){
displayAll();
notify("Seed Batch Deleted","Inventory record removed.");
}

});

item.appendChild(remove);
list.appendChild(item);

});

}

/* HARVEST HISTORY */

function displayAssessmentHistory(){

const records=readStorage(assessmentKey);
const search=normalize(get("assessmentSearch").value);
const filter=get("assessmentFilter").value;
const scope=get("assessmentScope").value;
const list=get("assessmentHistory");

list.replaceChildren();

const filtered=records.filter(r=>{

const searchable=normalize([
r.batchName,r.variety,r.plantingPlanName,r.planName,r.areaName
].join(" "));

return searchable.includes(search)&&
matchesScope(r,scope)&&
(filter==="all"||r.status===statuses[filter]);

});

text("assessmentCount",
"Showing "+filtered.length+" of "+records.length+" saved assessments");

if(!filtered.length){
list.textContent="No matching harvest assessments.";
return;
}

filtered.forEach(record=>{

const item=createRecord("🌻 "+record.batchName,[
"Planting Plan: "+linkedLabel(record),
"Variety: "+record.variety,
"Inspected Heads: "+formatNumber(record.inspectedHeads),
"Readiness Score: "+formatNumber(record.score)+"%",
"Status: "+record.status,
"Recorded: "+(record.date||record.createdAt||"Unknown")
]);

item.style.borderLeftColor=assessmentColor(record.status);

const details=document.createElement("details");
const summary=document.createElement("summary");
summary.textContent="View Assessment Details";
details.appendChild(summary);

[
"Observed Conditions: "+(Array.isArray(record.conditions)?record.conditions.join(", "):"Not recorded"),
"Mold or Rot: "+(record.damage||"Unknown"),
"Recommendation: "+(record.advice||"Not recorded"),
"Next Action: "+(record.action||"Not recorded"),
"Connected Advisory: "+(record.contextAdvice||"Not recorded")
].forEach(value=>{
const p=document.createElement("p");
p.textContent=value;
details.appendChild(p);
});

item.appendChild(details);

item.appendChild(createButton("Delete Assessment","danger",()=>{
deleteRecord(assessmentKey,record,displayAll);
}));

list.appendChild(item);

});

}

/* YIELD HISTORY */

function displayYieldHistory(){

const records=readStorage(yieldKey);
const list=get("yieldHistory");
const search=normalize(get("yieldSearch").value);
const scope=get("yieldScope").value;

list.replaceChildren();

const filtered=records.filter(r=>
matchesScope(r,scope)&&
normalize([
r.batchName,r.variety,r.plantingPlanName,r.planName
].join(" ")).includes(search)
);

text("yieldCount","Showing "+filtered.length+" of "+records.length+" saved estimations");

if(!filtered.length){
list.textContent="No matching yield estimations.";
return;
}

filtered.forEach(record=>{

const item=createRecord("⚖️ "+(record.batchName||"Seed Yield Estimation"),[
"Planting Plan: "+linkedLabel(record),
"Harvestable Heads: "+formatNumber(record.flowerCount),
"Average Seeds per Head: "+formatNumber(record.averageSeeds),
"Estimated Usable Rate: "+formatNumber(record.usableRate)+"%",
"Weight of 100 Seeds: "+formatNumber(record.seedWeight)+" g",
"Estimated Total Seeds: "+formatNumber(record.totalSeeds),
"Estimated Usable Seeds: "+formatNumber(record.usableSeeds),
"Estimated Rejected Seeds: "+formatNumber(record.rejectedSeeds),
"Estimated Usable Weight: "+formatNumber(record.totalWeight)+" kg",
"Recorded: "+(record.date||record.createdAt||"Unknown")
]);

const note=document.createElement("p");
note.className="small";
note.textContent="Estimated production only. Not included in actual inventory.";
item.appendChild(note);

item.appendChild(createButton("Delete Estimation","danger",()=>{
deleteRecord(yieldKey,record,displayAll);
}));

list.appendChild(item);

});

}

/* EXPORT INVENTORY */

get("exportInventory").addEventListener("click",()=>{

const inventory=readStorage(inventoryKey);

if(!inventory.length){
notify("No Inventory","There are no seed batches to export.","info");
return;
}

const lines=[
"SMART SUNFLOWER CARE SYSTEM",
"SEED INVENTORY REPORT",
"Generated: "+new Date().toLocaleString(),
"Total batches: "+inventory.length,
"Available stock: "+formatNumber(sumField(inventory,"remaining"))+" kg",
""
];

inventory.forEach((batch,index)=>{
lines.push(
"Batch "+(index+1),
"Name: "+batch.name,
"Planting plan: "+linkedLabel(batch),
"Variety: "+batch.variety,
"Collection date: "+batch.collectionDate,
"Original weight: "+batch.weight+" kg",
"Remaining weight: "+batch.remaining+" kg",
"Storage location: "+batch.location,
"Condition: "+conditionLabel(batch.condition),
"Notes: "+(batch.notes||"None"),
""
);

if(Array.isArray(batch.movements)){
batch.movements.forEach(m=>{
lines.push("Movement: "+(m.date||m.createdAt||"")+
" | "+m.reason+" | "+(m.quantity??m.amount)+" kg");
});
}

lines.push("------------------------------","");
});

const blob=new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"});
const url=URL.createObjectURL(blob);
const link=document.createElement("a");

link.href=url;
link.download="sunflower-seed-inventory-"+today()+".txt";

document.body.appendChild(link);
link.click();
link.remove();

setTimeout(()=>URL.revokeObjectURL(url),1000);

});

/* HISTORY CONTROLS */

get("clearAssessment").addEventListener("click",()=>{
clearRecords(assessmentKey,displayAll);
});

get("clearYield").addEventListener("click",()=>{
clearRecords(yieldKey,displayAll);
});

["inventorySearch","inventoryFilter","inventoryScope"].forEach(id=>{
get(id).addEventListener("input",displayInventory);
});

["assessmentSearch","assessmentFilter","assessmentScope"].forEach(id=>{
get(id).addEventListener("input",displayAssessmentHistory);
});

["yieldSearch","yieldScope"].forEach(id=>{
get(id).addEventListener("input",displayYieldHistory);
});

function displayAll(){
updateOverview();
displayInventory();
displayAssessmentHistory();
displayYieldHistory();
updateConnectedData();
}

/* CROSS-MODULE SYNCHRONIZATION */

window.addEventListener("storage",event=>{

const sourceKeys=[
plantingKey,
activePlanKey,
"sunflowerWeatherHistory",
"sunflowerDiseaseHistory",
"sunflowerWateringAssessments",
"sunflowerSoilHistory"
];

if(sourceKeys.includes(event.key)||event.key===null){
refreshPlans();
resetAssessment();
}

if([
assessmentKey,yieldKey,inventoryKey,
...sourceKeys
].includes(event.key)||event.key===null){
displayAll();
}

});

window.addEventListener("pageshow",()=>{
refreshPlans();
displayAll();
});

/* INITIALIZE SYSTEM */

setupVarieties();

get("plantingDate").value=today();
get("collectionDate").value=today();
get("collectionDate").max=today();

refreshPlans();
importActivePlantingPlan();
resetAllResults();
displayAll();

})();
