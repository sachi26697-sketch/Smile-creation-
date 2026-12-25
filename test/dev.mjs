// Local stand-in for Vercel + Supabase (PostgREST, Auth, Storage). Run from a folder that has @electric-sql/pglite.
import {PGlite} from '@electric-sql/pglite'; import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto'; import http from 'http'; import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
const S='/home/user/smile-creation/', R='/home/user/proposal-site/', db=new PGlite({extensions:{pgcrypto}}), OWNER='sachi26698@gmail.com', PORT=+process.env.PORT||4173;
await db.exec(`create role anon; create role authenticated; create role service_role; create schema extensions; create extension pgcrypto schema extensions; create schema storage; create schema auth;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id serial,bucket_id text,name text,metadata jsonb,unique(bucket_id,name)); alter table storage.objects enable row level security;
 grant usage on schema storage, auth to anon, authenticated; grant all on storage.objects to anon, authenticated; grant usage on sequence storage.objects_id_seq to anon, authenticated;
 create table auth.users(id uuid primary key default gen_random_uuid(), email text unique, pw text, encrypted_password text, email_confirmed_at timestamptz, created_at timestamptz default now(), last_sign_in_at timestamptz);
 create table auth.sessions(id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete cascade, created_at timestamptz default now(), refreshed_at timestamp, user_agent text);
 create type auth.factor_status as enum('unverified','verified'); create table auth.mfa_factors(id uuid primary key default gen_random_uuid(), user_id uuid, status auth.factor_status default 'unverified', secret text);
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
 create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;`);
for(const f of ['schema','002_features','003_secure_demo','004_song_secs','005_talk_gifts']){await db.exec(fs.readFileSync(R+'db/'+f+'.sql','utf8'));if(f==='schema')await db.exec("insert into app.settings(pass_hash) values ('x')")}
await db.query('select app.load_words($1)',[fs.readFileSync(R+'db/words.json','utf8')]); await db.query('insert into auth.users(email,pw,email_confirmed_at) values ($1,$2,now())',[OWNER,'owner-pass-12345']);
await db.exec(fs.readFileSync(S+'db/001_platform.sql','utf8')); console.log('schema ok');
const files=new Map(), T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const CSP=fs.readFileSync(S+'deploy/build.sh','utf8').match(/"Content-Security-Policy":\s*"([^"]+)"/)[1].replaceAll('https://jyadicppfrxmilozpsoo.supabase.co',"'self'").replace("frame-ancestors 'self'",'frame-ancestors *').replace('; upgrade-insecure-requests','');
const as=async(claims,ip,f)=>{await db.exec('begin; set local role '+(claims?'authenticated':'anon'));try{await db.query("select set_config('request.headers',$1,true), set_config('request.jwt.claims',$2,true)",[JSON.stringify({'cf-connecting-ip':ip}),claims?JSON.stringify(claims):'']);const r=await f();await db.exec('commit');return r}catch(e){await db.exec('rollback');throw e}};
let q=Promise.resolve(); const lock=f=>q=q.then(f,f), sql=(s,a)=>lock(()=>db.query(s,a)).then(r=>r.rows);
const access=new Map(), refresh=new Map(), mail=[];
const factors=async u=>(await sql('select id,status from auth.mfa_factors where user_id=$1',[u])).map(f=>({...f,factor_type:'totp'}));
const issue=async(u,sid,aal)=>{const a='h.'+Buffer.from(JSON.stringify({sub:u.id,aal,session_id:sid})).toString('base64url')+'.'+crypto.randomUUID(),r=crypto.randomUUID();access.set(a,{sub:u.id,email:u.email,session_id:sid,aal,exp:Date.now()+36e5});refresh.set(r,{u,sid,aal});return{access_token:a,refresh_token:r,expires_in:3600,token_type:'bearer',user:{id:u.id,email:u.email,factors:await factors(u.id)}}};
const start=async(u,ua)=>{const [s]=await sql('insert into auth.sessions(user_id,user_agent) values($1,$2) returning id',[u.id,ua]);return issue(u,s.id,'aal1')};
const who=rq=>{const c=access.get((rq.headers.authorization||'').replace('Bearer ',''));return !c?null:c.exp<Date.now()?null:c};
async function auth(p,rq,b,u,J){const ua=rq.headers['user-agent'],bad=(s,c)=>J(s,{code:s,error_code:c,msg:c});
 if(p==='token'){if(u.searchParams.get('grant_type')==='password'){const [x]=await sql('select * from auth.users where email=lower($1) and coalesce(encrypted_password = extensions.crypt($2, encrypted_password), pw=$2)',[b.email,b.password]);return x?J(200,await start(x,ua)):bad(400,'invalid_credentials')}
  const r=refresh.get(b.refresh_token);refresh.delete(b.refresh_token);const [s]=r?await sql('select 1 from auth.sessions where id=$1',[r.sid]):[];return s?J(200,await issue(r.u,r.sid,r.aal)):bad(400,'refresh_token_not_found')}
 if(p==='signup'){if((b.password||'').length<6)return bad(422,'weak_password');try{const [x]=await sql('insert into auth.users(email,pw,email_confirmed_at) values (lower($1),$2,now()) returning *',[b.email,b.password]);return J(200,await start(x,ua))}catch(e){return bad(422,/unique|duplicate/.test(e.message)?'user_already_exists':'unexpected')}}
 if(p==='recover'){const [x]=await sql('select * from auth.users where email=$1',[b.email]);if(x){const s=await start(x,ua);mail.push({to:x.email,link:u.searchParams.get('redirect_to')+`#access_token=${s.access_token}&expires_in=3600&refresh_token=${s.refresh_token}&token_type=bearer&type=recovery`})}return J(200,{})}
 const c=who(rq);if(!c)return bad(401,'bad_jwt');
 if(p==='user'&&rq.method==='GET')return J(200,{id:c.sub,email:c.email,factors:await factors(c.sub)});
 if(p==='user'){if((b.password||'').length<6)return bad(422,'weak_password');await sql('update auth.users set pw=$1 where id=$2',[b.password,c.sub]);return J(200,{id:c.sub})}
 if(p==='logout'){await sql('delete from auth.sessions where id=$1',[c.session_id]);return J(204)}
 return bad(404,'none')}
const sweep=async()=>{await sql('select sc.sweep()');const [r]=await sql('select public.sc_trash() t');let n=0;for(const id of r.t){for(const k of [...files.keys()])if(k.split('/')[1]===id){files.delete(k);n++}await sql("delete from storage.objects where name like $1||'/%'",[id]);await sql('select public.sc_trash($1)',[id])}return{pages:r.t.length,files:n}};
http.createServer(async(rq,rs)=>{const u=new URL(rq.url,'http://x'),b=[];for await(const c of rq)b.push(c);const body=Buffer.concat(b),ip=rq.headers['x-test-ip']||'1.1.1.1',J=(s,o)=>{rs.writeHead(s,{'content-type':'application/json'});rs.end(o===undefined?'':JSON.stringify(o))};
 try{let m;
  if(m=u.pathname.match(/^\/auth\/v1\/(.+)$/))return await auth(m[1],rq,JSON.parse(body.toString()||'{}'),u,J);
  if(m=u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/)){const c=rq.headers.authorization?who(rq):null;if(rq.headers.authorization&&!c)return J(401,{code:'PGRST303',message:'JWT expired'});const a=JSON.parse(body.toString()||'{}'),k=Object.keys(a);
   const r=await lock(()=>as(c,ip,()=>db.query(`select public.${m[1]}(${k.map((x,i)=>`${x} => $${i+1}`).join(',')}) r`,k.map(x=>a[x]!==null&&typeof a[x]==='object'?JSON.stringify(a[x]):a[x]))));return J(200,r.rows[0].r)}
  if(m=u.pathname.match(/^\/storage\/v1\/object\/(?:(public|authenticated)\/)?(pages|receipts)\/(.+)$/)){const [,how,bk,n]=m,c=rq.headers.authorization?who(rq):null,key=bk+'/'+n;
   if(rq.method==='GET'){if(how==='public'&&bk!=='pages')return J(400,{error:'not public'});if(how!=='public'){const r=await lock(()=>as(c,ip,()=>db.query('select 1 from storage.objects where bucket_id=$1 and name=$2',[bk,n])));if(!r.rows.length)return J(400,{error:'not found'})}const f=files.get(key);if(!f)return J(400,{error:'not found'});rs.writeHead(200,{'content-type':f.type,'content-length':f.body.length});return rs.end(f.body)}
   if(rq.method==='POST'){const [bkt]=await sql('select * from storage.buckets where id=$1',[bk]),type=rq.headers['content-type'];if(body.length>bkt.file_size_limit)return J(413,{error:'too big'});if(!bkt.allowed_mime_types.includes(type))return J(415,{error:'type '+type});await lock(()=>as(c,ip,()=>db.query('insert into storage.objects(bucket_id,name,metadata) values($1,$2,$3)',[bk,n,JSON.stringify({size:body.length})])));files.set(key,{body,type});return J(200,{Key:key})}
   if(rq.method==='DELETE'){const r=await lock(()=>as(c,ip,()=>db.query('delete from storage.objects where bucket_id=$1 and name=$2 returning id',[bk,n])));if(!r.rows.length)return J(400,{error:'denied'});files.delete(key);return J(200,{message:'ok'})}}
  if(u.pathname==='/functions/v1/sweep')return J(200,await sweep());
  if(u.pathname==='/__sql')return J(200,await sql(body.toString())); if(u.pathname==='/__mail')return J(200,mail); if(u.pathname==='/__files')return J(200,[...files.keys()]);
  if(u.pathname==='/config.js'){rs.writeHead(200,{'content-type':T['.js']});return rs.end(fs.readFileSync(S+'site/config.js','utf8').replace(/https:\/\/\w+\.supabase\.co/,"' + location.origin + '"))}
  let p=u.pathname==='/'?'/index.html':u.pathname;if(!path.extname(p))p=/^\/(app|admin|terms|page)$/.test(p)?p+'.html':/^\/(demo\/\w+|[a-z0-9-]{3,40})\/?$/.test(p)?'/page.html':p;const f=S+'site'+p;if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return J(404,{});
  const d=fs.readFileSync(f),h={'content-type':T[path.extname(f)]||'application/octet-stream','content-security-policy':CSP,'accept-ranges':'bytes'},g=rq.headers.range?.match(/(\d+)-(\d*)/);
  if(g){const s=+g[1],e=g[2]?+g[2]:d.length-1;rs.writeHead(206,{...h,'content-range':`bytes ${s}-${e}/${d.length}`});return rs.end(d.subarray(s,e+1))} rs.writeHead(200,h);rs.end(d)
 }catch(e){J(/permission denied|row-level|login|not allowed/.test(e.message)?401:400,{message:e.message})}}).listen(PORT,'0.0.0.0',()=>console.log('up'));
