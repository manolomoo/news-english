# python3 tools/build_audio.py week01  → week01-audio/*.mp3 + week01-audio.js（需先 node tools/collect.js week01 > /tmp/week01.json）
# 聲音：en-US-AndrewNeural，預設語速（不加 rate）。加 --force 會重產已有檔。
import asyncio,hashlib,json,os,subprocess,sys,edge_tts
args=[a for a in sys.argv[1:] if not a.startswith("--")]
wk=args[0];texts=json.load(open(f"/tmp/{wk}.json"));VOICE="en-US-AndrewNeural";force="--force" in sys.argv
os.makedirs(f"{wk}-audio",exist_ok=True)
def fn(t):return f"{wk}-audio/en_"+hashlib.sha1(t.encode()).hexdigest()[:16]+".mp3"
async def synth(t,out):
    raw=out+".raw"
    try:
        await edge_tts.Communicate(t,VOICE).save(raw)
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",raw,"-ac","1","-ar","24000","-b:a","96k",out],check=True)
    finally:
        if os.path.exists(raw):
            try:os.remove(raw)
            except OSError:pass
async def try_n(t,out,ntry=8):
    last=None
    for n in range(ntry):
        try:
            await synth(t,out);return
        except Exception as e:
            last=e
            print(f"  retry {n+1}/{ntry} {t[:90]!r}: {type(e).__name__}: {e}",flush=True)
            await asyncio.sleep(min(2*(n+1),12))
    raise last
async def one(t,sem):
    out=fn(t)
    if os.path.exists(out) and not force:return
    async with sem:
        await try_n(t,out)
async def main():
    sem=asyncio.Semaphore(2)
    results=await asyncio.gather(*[one(t,sem) for t in texts],return_exceptions=True)
    fail=[t for t,r in zip(texts,results) if isinstance(r,BaseException)]
    if fail:
        print(f"{len(fail)} failed in batch, retrying serially...",flush=True)
        still=[]
        for t in fail:
            try:
                await try_n(t,fn(t),ntry=8)
            except Exception as e:
                print(f"  STILL FAIL {t!r}: {e}",flush=True)
                still.append(t)
        if still:
            raise SystemExit(f"{len(still)} texts still failed for {wk}")
asyncio.run(main())
with open(f"{wk}-audio.js","w") as f:
    f.write("window.UNIT_C=window.UNIT_C||{};\nObject.assign(window.UNIT_C,{\n"+",\n".join(f"  {json.dumps(t,ensure_ascii=False)}: {json.dumps(fn(t))}" for t in texts)+"\n});\n")
print(len(texts))
