// Only stable versions have downloadable builds. Compare components numerically.
export function compareVersions(left,right) {
  const parse=value=>{
    if(typeof value!=="string" || !/^(0|[1-9]\d{0,8})(\.(0|[1-9]\d{0,8})){2}$/.test(value))
      throw Error("The release version is missing or invalid.");
    return value.split(".").map(Number);
  };
  const a=parse(left),b=parse(right);
  return a[0]-b[0] || a[1]-b[1] || a[2]-b[2];
}

export function releaseLinks(repo) {
  if(!/^[\w-]+\/[\w.-]+$/.test(repo) || /\/\.{1,2}$/.test(repo)) throw Error("Invalid release repository.");
  return {api:"https://api.github.com/repos/"+repo+"/releases/latest",page:"https://github.com/"+repo+"/releases"};
}

export function releaseDetails(data,repo,current,portable) {
  if(data?.draft!==false || data.prerelease!==false || !/^v[0-9]/.test(data.tag_name))
    throw Error("No stable release found.");
  const version=data.tag_name.slice(1);
  const newer=compareVersions(version,current)>0;
  const file=portable?"Rental-Issues-Board.html":"Rental-Issues-Board-"+version+".zip";
  const {page}=releaseLinks(repo);
  const download=page+"/download/v"+version+"/"+file;
  const asset=data.assets?.find(a=>a.name===file && a.state==="uploaded" && a.size>0 && a.browser_download_url===download);
  const record={tag_name:data.tag_name,draft:false,prerelease:false,assets:asset?[asset]:[]};
  return {version,newer,download:newer && asset ? download:null,notes:page+"/tag/v"+version,record};
}
