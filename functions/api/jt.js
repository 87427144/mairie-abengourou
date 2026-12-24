const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const MAX_VIDEO_SIZE=1024*1024*1024;
const MAX_PART_SIZE=64*1024*1024;
const UPLOAD_ID_RE=/^[A-Za-z0-9_+=/-]{8,512}$/;
const UUID_RE=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
async function ensureTable(db){await db.prepare("CREATE TABLE IF NOT EXISTS jt_editions (id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL, video_url TEXT NOT NULL, duration INTEGER NOT NULL, published_date TEXT NOT NULL, created_at TEXT NOT NULL)").run()}
function authorized(request,env){return !!env.JT_ADMIN_TOKEN&&request.headers.get("Authorization")==="Bearer "+env.JT_ADMIN_TOKEN}
export async function onRequestGet({env}){if(!env.NEWS_DB)return json({error:"Base de données indisponible."},503);try{await ensureTable(env.NEWS_DB);const {results}=await env.NEWS_DB.prepare("SELECT id,title,description,video_url,duration,published_date FROM jt_editions ORDER BY published_date DESC, created_at DESC").all();return json({episodes:results.map(x=>({id:x.id,title:x.title,description:x.description,videoUrl:x.video_url,duration:x.duration,date:x.published_date}))})}catch(e){console.error("Lecture JT impossible",e);return json({error:"Impossible de charger les éditions."},500)}}
export async function onRequestUpload({request,env}){
  if(!authorized(request,env))return json({error:env.JT_ADMIN_TOKEN?"Code administrateur incorrect.":"Publication non configurée : ajoutez JT_ADMIN_TOKEN dans Cloudflare."},env.JT_ADMIN_TOKEN?401:503);
  if(!env.NEWS_IMAGES)return json({error:"Stockage vidéo R2 indisponible. Vérifiez la liaison NEWS_IMAGES."},503);
  const url=new URL(request.url),action=url.searchParams.get("action")||"";
  const id=url.searchParams.get("id")||"";
  const uploadId=url.searchParams.get("uploadId")||"";
  const validId=UUID_RE.test(id);
  const validUpload=UPLOAD_ID_RE.test(uploadId);

  try{
    if(request.method==="POST"&&action==="create"){
      let data;try{data=await request.json()}catch{return json({error:"Données d’importation invalides."},400)}
      const size=Number(data?.size);
      if(!Number.isSafeInteger(size)||size<1||size>MAX_VIDEO_SIZE)return json({error:"La vidéo doit peser au maximum 1 Go."},413);
      const videoId=crypto.randomUUID(),key="jt-videos/"+videoId+".mp4";
      const multipart=await env.NEWS_IMAGES.createMultipartUpload(key,{httpMetadata:{contentType:"video/mp4",cacheControl:"public, max-age=31536000, immutable"},customMetadata:{purpose:"jt-mairie"}});
      return json({ok:true,id:videoId,uploadId:multipart.uploadId,partSize:50*1024*1024},201);
    }

    if(request.method==="PUT"&&action==="part"){
      const partNumber=Number(url.searchParams.get("partNumber"));
      const length=Number(request.headers.get("Content-Length")||0);
      if(!validId||!validUpload||!Number.isInteger(partNumber)||partNumber<1||partNumber>10000)return json({error:"Paramètres de transfert invalides."},400);
      if(!request.body||!Number.isSafeInteger(length)||length<1||length>MAX_PART_SIZE)return json({error:"Fragment vidéo invalide ou trop volumineux."},413);
      const multipart=env.NEWS_IMAGES.resumeMultipartUpload("jt-videos/"+id+".mp4",uploadId);
      const part=await multipart.uploadPart(partNumber,request.body);
      return json({ok:true,partNumber:part.partNumber,etag:part.etag});
    }

    if(request.method==="POST"&&action==="complete"){
      if(!validId||!validUpload)return json({error:"Paramètres de finalisation invalides."},400);
      let data;try{data=await request.json()}catch{return json({error:"Liste des fragments invalide."},400)}
      const parts=Array.isArray(data?.parts)?data.parts:[];
      if(!parts.length||parts.length>10000||parts.some((p,i)=>!Number.isInteger(p?.partNumber)||p.partNumber!==i+1||typeof p?.etag!=="string"||!p.etag))return json({error:"La liste des fragments est incomplète ou invalide."},400);
      const multipart=env.NEWS_IMAGES.resumeMultipartUpload("jt-videos/"+id+".mp4",uploadId);
      await multipart.complete(parts.map(p=>({partNumber:p.partNumber,etag:p.etag})));
      return json({ok:true,id,videoUrl:"/api/jt/video/"+id},201);
    }

    if(request.method==="DELETE"&&action==="abort"){
      if(!validId||!validUpload)return json({error:"Paramètres d’annulation invalides."},400);
      const multipart=env.NEWS_IMAGES.resumeMultipartUpload("jt-videos/"+id+".mp4",uploadId);
      await multipart.abort();
      return json({ok:true});
    }

    return json({error:"Opération d’importation non reconnue."},405);
  }catch(e){
    console.error("Opération multipart JT impossible",e);
    return json({error:"Le transfert vidéo a échoué. Vérifiez votre connexion puis réessayez."},500);
  }
}
export async function onRequestVideo({request,env,params}){if(!env.NEWS_IMAGES)return new Response("Stockage vidéo indisponible.",{status:503});const id=params?.id||"";if(!UUID_RE.test(id))return new Response("Vidéo introuvable.",{status:404});const key="jt-videos/"+id+".mp4";try{const object=await env.NEWS_IMAGES.get(key,{range:request.headers});if(!object)return new Response("Vidéo introuvable.",{status:404});const headers=new Headers();object.writeHttpMetadata(headers);headers.set("Content-Type","video/mp4");headers.set("Accept-Ranges","bytes");headers.set("Cache-Control","public, max-age=31536000, immutable");headers.set("ETag",object.httpEtag);let status=200;if(object.range){const start=object.range.offset||0;const size=object.range.length??object.size;headers.set("Content-Range","bytes "+start+"-"+(start+size-1)+"/"+object.size);headers.set("Content-Length",String(size));status=206}else headers.set("Content-Length",String(object.size));return new Response(request.method==="HEAD"?null:object.body,{status,headers})}catch(e){console.error("Lecture vidéo JT impossible",e);if(String(e?.message||"").includes("10039"))return new Response(null,{status:416,headers:{"Content-Range":"bytes */*"}});return new Response("Impossible de lire la vidéo.",{status:500})}}
export async function onRequestPost({request,env}){if(!env.NEWS_DB)return json({error:"Base de données indisponible."},503);if(!authorized(request,env))return json({error:env.JT_ADMIN_TOKEN?"Code administrateur incorrect.":"Publication non configurée : ajoutez JT_ADMIN_TOKEN dans Cloudflare."},env.JT_ADMIN_TOKEN?401:503);let data;try{data=await request.json()}catch{return json({error:"Données invalides."},400)}const title=typeof data.title==="string"?data.title.trim():"",description=typeof data.description==="string"?data.description.trim():"",videoUrl=typeof data.videoUrl==="string"?data.videoUrl.trim():"",date=typeof data.date==="string"?data.date:"",duration=Number(data.duration);const ownedVideo=/^\/api\/jt\/video\/[0-9a-f-]{36}$/i.test(videoUrl);if(!title||title.length>180||!description||description.length>1200||!ownedVideo||!/^(\d{4})-(\d{2})-(\d{2})$/.test(date)||!Number.isInteger(duration)||duration<1||duration>300)return json({error:"Vérifiez les champs, le fichier vidéo et la durée maximale de 5 minutes."},400);const id=crypto.randomUUID(),created=new Date().toISOString();try{await ensureTable(env.NEWS_DB);await env.NEWS_DB.prepare("INSERT INTO jt_editions (id,title,description,video_url,duration,published_date,created_at) VALUES (?,?,?,?,?,?,?)").bind(id,title,description,videoUrl,duration,date,created).run();return json({ok:true,id},201)}catch(e){console.error("Publication JT impossible",e);return json({error:"Le serveur n’a pas pu enregistrer cette édition."},500)}}
export async function onRequestDelete({request,env,params}){if(!authorized(request,env))return json({error:env.JT_ADMIN_TOKEN?"Code administrateur incorrect.":"Publication non configurée."},env.JT_ADMIN_TOKEN?401:503);if(!env.NEWS_DB)return json({error:"Base de données indisponible."},503);const id=params?.id||"";if(!UUID_RE.test(id))return json({error:"Identifiant d’édition invalide."},400);try{await ensureTable(env.NEWS_DB);const episode=await env.NEWS_DB.prepare("SELECT video_url FROM jt_editions WHERE id=?").bind(id).first();if(!episode)return json({error:"Cette édition n’existe plus."},404);const match=typeof episode.video_url==="string"?episode.video_url.match(/^\/api\/jt\/video\/([0-9a-f-]{36})$/i):null;if(match&&env.NEWS_IMAGES)await env.NEWS_IMAGES.delete("jt-videos/"+match[1]+".mp4");await env.NEWS_DB.prepare("DELETE FROM jt_editions WHERE id=?").bind(id).run();return json({ok:true})}catch(e){console.error("Suppression JT impossible",e);return json({error:"Impossible de supprimer cette édition."},500)}}
