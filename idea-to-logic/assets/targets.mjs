export const TARGET_MODES=[['direct','Set an end target directly'],['absolute','Baseline plus/minus an absolute amount'],['points','Baseline plus/minus percentage points'],['relative','Baseline plus/minus a relative percentage'],['annual','Derive end target from annual milestones']];
const txt=x=>String(x??'').trim(), norm=x=>txt(x).toLowerCase();
export const percentage=i=>/^(?:percent(?:age)?(?:\s.*)?|%|percentage points?|pp)$/i.test(txt(i.unit));
export const count=i=>/^(?:count(?:\s.*)?|number(?:\s.*)?|people|participants|persons|households|events|organisations|organizations|communities|units|facilities|schools|sessions|reports|children|adults|individuals)$/i.test(txt(i.unit));
export function numberValue(x){
 let s=txt(x);if(!s)return null;if(/^[-+]?\d{1,3}(,\d{3})+(\.\d+)?%?$/.test(s))s=s.replaceAll(',','');
 if(!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)%?$/.test(s))return null;
 const v=Number(s.replace(/%$/,''));return Number.isFinite(v)?v:null;
}
const pending=x=>/^(pending|not established|not yet|tbd|unknown|n\/?a|to be|awaiting)/i.test(txt(x));
const fmt=n=>String(Number(n.toFixed(8)));
function numericIssue(i,v,what){if(v===null)return '';if(percentage(i)&&(v<0||v>100))return 'Invalid percentage '+what+' — must be between 0 and 100.';if(count(i)&&v<0)return 'Invalid negative count for '+what+' — cannot be negative.';if(count(i)&&!Number.isInteger(v))return 'Invalid fractional count for '+what+' — use a whole number.';return '';}

export const ANNUAL_MODES=[['none','No annual breakdown planned'],['sum','Annual additional outputs — sum period targets'],['baseline_plus','Annual net change — baseline plus annual changes'],['cumulative','Cumulative to date — use final milestone'],['snapshot','Outcome / stock at each year-end — use final milestone'],['weighted','Period percentage — weighted by denominators'],['unique','Unique project reach — separately deduplicated end target'],['milestone','Qualitative or binary milestone — final period description']];
export const BASELINE_STATUSES=['Not specified','Measured','Estimated','Pending collection','Not applicable'];
export const REPORTING_CALENDARS=['Not specified','Project years','Calendar years','Donor reporting cycle','Other / custom'];
export const baselineUnavailable=i=>['Pending collection','Not applicable'].includes(i.baselineStatus||'');
const annualLabel=mode=>ANNUAL_MODES.find(x=>x[0]===mode)?.[1]||'Unknown aggregation rule';
export function annualDetails(i){
 const mode=i?.annualMode||'none',ms=Array.isArray(i?.milestones)?i.milestones:[],issues=[],rows=[];
 if(mode==='none')return {value:null,display:'No annual breakdown',basis:annualLabel(mode),issues:ms.length?['Choose a method for the existing annual milestones.']:[],rows};
 if(mode==='milestone'){if(percentage(i)||count(i))issues.push('Qualitative milestones require a qualitative, binary or descriptive indicator unit.');if(!ms.length)issues.push('Add at least one reporting milestone.');const seen=new Set();for(let j=0;j<ms.length;j++){let r=ms[j],period=txt(r.period),v=txt(r.value);if(!period||!v)issues.push('Complete the period and milestone description for row '+(j+1)+'.');if(seen.has(period.toLowerCase())&&period)issues.push('Duplicate reporting period: '+period+'.');seen.add(period.toLowerCase());rows.push({period:period||'Period '+(j+1),planned:v||'Pending',denominator:'',aggregate:v||'Pending',startDate:r.startDate||'',endDate:r.endDate||''});}const basis='The final qualitative or binary milestone is the end target; earlier milestones describe progress, not additive values.';return {value:null,display:issues.length?'Pending — review annual plan':txt(ms.at(-1)?.value)||'Pending',basis,issues,rows};}
 if(!ANNUAL_MODES.some(x=>x[0]===mode))issues.push('Choose a valid annual aggregation rule.');
 if(!ms.length)issues.push('Add at least one annual milestone.');
 if(ms.length>20)issues.push('Use at most 20 reporting periods.');
 if(mode==='sum'&&percentage(i))issues.push('Percentage levels are not additive. Use a year-end milestone or weighted percentage.');
 if(mode==='baseline_plus'&&percentage(i))issues.push('Annual changes in percentage indicators require explicit percentage-point or relative planning. Use year-end percentage milestones instead.');
 if(mode==='weighted'&&!percentage(i))issues.push('Weighted percentage aggregation requires a percentage indicator.');
 if(mode==='unique'&&!count(i))issues.push('Unique reach requires a count indicator.');
 const baseline=baselineUnavailable(i)?null:numberValue(i.baseline);if(mode==='baseline_plus'&&baseline===null)issues.push('A numeric baseline is required for baseline plus annual changes; do not assume zero.');
 if(mode==='baseline_plus'&&numericIssue(i,baseline,'baseline'))issues.push(numericIssue(i,baseline,'baseline'));
 let sum=0,weight=0,numerator=0,previous=null,previousPeriod=null,seen=new Set(),runningValid=true;
 const valNumbers=[];
 for(let j=0;j<ms.length;j++){
 const x=ms[j],period=txt(x.period),v=numberValue(x.value),d=numberValue(x.denominator),label=period||'Period '+(j+1),key=period.toLowerCase();
 if(!period)issues.push('Name reporting period '+(j+1)+'.');
 if(period&&seen.has(key))issues.push('Duplicate reporting period: '+period+'.');if(period)seen.add(key);const yearKey=period.match(/^(?:Year\s+)?(\d{1,4})$/i);if(yearKey){const y=Number(yearKey[1]);if(previousPeriod!==null&&y<previousPeriod)issues.push('Reporting periods are not in chronological order.');previousPeriod=y;}else previousPeriod=null;
 let ok=true;if(v===null){issues.push(label+': enter a numeric milestone or leave the overall target pending.');ok=false;}
 if(v!==null){
 if(mode==='baseline_plus'){if(count(i)&&!Number.isInteger(v)){issues.push(label+': net count change must be a whole number.');ok=false;}}
 else {const bad=numericIssue(i,v,'annual milestone');if(bad){issues.push(label+': '+bad);ok=false;}}
 if(mode==='sum'&&v<0){issues.push(label+': annual additional outputs cannot be negative.');ok=false;}
 if(mode==='cumulative'&&previous!==null&&v<previous){issues.push(label+': cumulative-to-date milestone decreases; check the reporting definition.');ok=false;}
 if(mode==='weighted'&&(d===null||d<=0)){issues.push(label+': supply a positive denominator for weighting.');ok=false;}
 }
 runningValid=runningValid&&ok;let agg=null;
 if(ok){valNumbers.push(v);if(mode==='sum'||mode==='baseline_plus')sum+=v;if(mode==='weighted'){weight+=d;numerator+=v*d;}if(mode==='sum')agg=sum;if(mode==='baseline_plus'&&baseline!==null)agg=baseline+sum;if(mode==='cumulative'||mode==='snapshot')agg=v;if(mode==='weighted'&&weight>0)agg=numerator/weight;if(agg!==null){const invalid=numericIssue(i,agg,'running aggregate');if(invalid){issues.push(label+': '+invalid);runningValid=false;}}previous=v;}
 const pretty=n=>n===null?'Pending':fmt(n)+(percentage(i)?'%':'');rows.push({period:label,planned:txt(x.value)||'Pending',denominator:txt(x.denominator)||'',startDate:x.startDate||'',endDate:x.endDate||'',aggregate:mode==='unique'?'Not additive — deduplicate':runningValid?pretty(agg):'Pending'});
 }
 let value=null;
 if(mode==='sum')value=sum;else if(mode==='baseline_plus'&&baseline!==null)value=baseline+sum;else if(mode==='cumulative'||mode==='snapshot')value=previous;else if(mode==='weighted'&&weight>0)value=numerator/weight;else if(mode==='unique'){
 value=numberValue(i.annualEnd);if(value===null)issues.push('Enter a separately deduplicated project-wide unique target. Annual unique counts do not simply add.');
 const er=numericIssue(i,value,'unique end target');if(er)issues.push(er);
 if(value!==null&&valNumbers.length===ms.length&&ms.length&&(value<Math.max(...valNumbers)||value>valNumbers.reduce((a,b)=>a+b,0)))issues.push('Unique end target should be at least the largest annual count and no more than the sum, if periods cover the same project population.');
 if(!txt(i.annualNotes))issues.push('Describe how repeat participants will be identified and excluded across years.');
 }
 const bad=numericIssue(i,value,'project end target');if(bad)issues.push(bad);
 if(value!==null&&!Number.isFinite(value)){issues.push('Calculated annual aggregate is too large.');value=null;}
 if(!txt(i.annualNotes)&&mode==='weighted')issues.push('State the denominator definition and confirm comparability across periods.');
 const basis=mode==='sum'?'Sum of additional period targets; historical baseline is a reference, not added.':mode==='baseline_plus'?'Baseline + sum of annual net changes.':mode==='cumulative'?'Final cumulative-to-date milestone; do not sum cumulative values.':mode==='snapshot'?'Final year-end milestone; do not add percentages or stocks across years.':mode==='weighted'?'Sum of (period percentage × period denominator) ÷ total denominators; not a simple average.':mode==='unique'?'Separately deduplicated project-wide target; annual unique counts may overlap.':annualLabel(mode);
 return {value:issues.length?null:value,display:issues.length||value===null?'Pending — review annual plan':fmt(value)+(percentage(i)?'%':''),basis,issues,rows};
}
export function targetDetails(i){if(!i)return {value:null,display:'Not established',basis:'Not established',issues:[]};
 const mode=i.targetMode||'direct';if(mode==='annual'){const a=annualDetails(i),issues=[...a.issues];if(i.annualMode==='none'||!i.annualMode)issues.push('Choose an annual aggregation rule and add milestones.');if(baselineUnavailable(i)&&numberValue(i.baseline)!==null)issues.push('Baseline status contradicts the numeric baseline.');const bi=numericIssue(i,baselineUnavailable(i)?null:numberValue(i.baseline),'baseline');if(bi&&!issues.includes(bi))issues.push(bi);return {value:issues.length?null:a.value,display:issues.length?'Pending — review annual plan':a.display,basis:a.basis,issues}}const b=baselineUnavailable(i)?null:numberValue(i.baseline),delta=numberValue(i.targetChange),direct=numberValue(i.target),issues=[];
 if(baselineUnavailable(i)&&numberValue(i.baseline)!==null)issues.push('Baseline status says pending or not applicable but a numeric value is present; resolve the contradiction.');let bIssue=numericIssue(i,b,'baseline');if(bIssue)issues.push(bIssue);
 if(count(i)&&/%$/.test(txt(i.baseline)))issues.push('Count baseline must not include a percent sign.');if((percentage(i)||count(i))&&txt(i.baseline)&&!pending(i.baseline)&&b===null)issues.push('Use a numeric baseline or explicitly mark it pending.');
 if(mode==='direct'){
 if(count(i)&&/%$/.test(txt(i.target)))issues.push('Count end target must not include a percent sign.');const dIssue=numericIssue(i,direct,'target');if(dIssue)issues.push(dIssue);
 if((percentage(i)||count(i))&&txt(i.target)&&!pending(i.target)&&direct===null)issues.push('Use a numeric end target or explicitly mark it pending.');
 return {value:issues.length?null:direct,display:txt(i.target)?(issues.length&&direct!==null?'INVALID — '+txt(i.target):direct!==null&&percentage(i)?fmt(direct)+'%':txt(i.target)):'Not established',basis:'Direct end target (no automatic change calculation)',issues};
 }
 if(!['absolute','points','relative'].includes(mode))issues.push('Choose a valid target calculation method.');
 if(mode==='absolute'&&percentage(i))issues.push('For a percentage indicator, use percentage points (absolute change) or relative percentage change explicitly.');if(mode==='points'&&!percentage(i))issues.push('Percentage-point changes require a percentage indicator.');
 if(b===null)issues.push('A numeric baseline is needed; missing is not zero.');
 if(delta===null)issues.push('Enter a signed change amount (e.g. 50 or -10).');
 if(mode==='relative'&&b===0)issues.push('Relative percentage change from a zero baseline does not establish a meaningful new target. Use an absolute or percentage-point change, or set an end target directly.');
 if(mode==='relative'&&b!==null&&b<0)issues.push('A relative change from a negative baseline needs an explicit end target and professional interpretation.');
 let value=null;if(!issues.length){value=mode==='relative'?b*(1+delta/100):b+delta;value=Number(value.toFixed(8));const check=numericIssue(i,value,'calculated target');if(check)issues.push(check);}
 const symbol=mode==='points'?' percentage points':mode==='relative'?'% relative':' '+(txt(i.unit)||'units');
 const baseText=txt(i.baseline)||'pending',changeText=txt(i.targetChange)||'pending';
 const basis=mode==='relative'?baseText+' × (1 + '+changeText+' / 100)':baseText+' + ('+changeText+symbol+')';
 return {value:issues.length?null:value,display:issues.length?'Pending — review calculation':fmt(value)+(percentage(i)?'%':''),basis,issues};
}
export function directionDetails(i){const b=baselineUnavailable(i)?null:numberValue(i.baseline),t=targetDetails(i),d=i.direction||'Not specified',issues=[];if(d==='Not specified')issues.push('Specify whether this indicator should increase, decrease, maintain or otherwise change.');if(i.targetMode==='annual'&&i.annualMode==='sum')return issues;if(b!==null&&t.value!==null){if(d==='Increase'&&t.value<=b+1e-8)issues.push('End target contradicts increase direction.');if(d==='Decrease'&&t.value>=b-1e-8)issues.push('End target contradicts decrease direction.');if(d==='Maintain'&&Math.abs(t.value-b)>1e-8)issues.push('End target differs from maintenance baseline; explain the intended range.');}return issues;}
export const finalTarget=i=>targetDetails(i).display;
export const targetBasis=i=>targetDetails(i).basis;
export function dateValidity(x){if(!/^\d{4}-\d{2}-\d{2}$/.test(txt(x)))return null;let n=Date.parse(x+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===x?n:false;}
