"""Exercise the actual app in Edge; optionally capture the captioned demo."""
import argparse
import functools
import os
import subprocess
import tempfile
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "submission"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def run(capture):
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(ROOT)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    url = f"http://127.0.0.1:{server.server_port}/"
    errors = []
    if capture and os.name == "nt":
        # The installed recorder is complete. Reuse it read-only, with all capture outputs on D:.
        current = Path(os.environ.get("PLAYWRIGHT_BROWSERS_PATH", "."))
        installed = Path(os.environ["LOCALAPPDATA"]) / "ms-playwright"
        if not any(current.glob("ffmpeg-*/ffmpeg*")) and any(installed.glob("ffmpeg-*/ffmpeg*")):
            os.environ["PLAYWRIGHT_BROWSERS_PATH"] = str(installed)
    try:
        with tempfile.TemporaryDirectory() as scratch, sync_playwright() as pw:
            browser = pw.chromium.launch(channel="msedge", headless=True)
            ctx = browser.new_context(viewport={"width":1440,"height":900}, reduced_motion="reduce")
            page = ctx.new_page()
            page.on("pageerror",lambda e: errors.append(str(e)))
            page.on("console",lambda m: errors.append(m.text) if m.type=="error" else None)
            page.goto(url)
            expect(page.locator("#accuracy")).to_have_text("79.8%")
            expect(page.locator("#recordId")).to_have_text("FM–281")
            page.screenshot(path=OUT / "01-field-lab.png", full_page=True)
            page.locator("#inspect").click()
            expect(page.locator("#verdict")).to_contain_text("Field record confirms Chinstrap")
            expect(page.locator("#accuracy")).to_have_text("79.8%")
            page.screenshot(path=OUT / "02-field-record.png")
            page.locator("#inspect").click()
            expect(page.locator("#accuracy")).to_have_text("86.6%")
            page.locator("#audit").scroll_into_view_if_needed()
            page.screenshot(path=OUT / "03-holdout-audit.png")
            page.reload()
            expect(page.locator("#accuracy")).to_have_text("86.6%")
            page.locator("#undo").click()
            expect(page.locator("#accuracy")).to_have_text("79.8%")
            page.locator("#recordChoice").select_option("2")
            expect(page.locator("#recordId")).to_have_text("FM–002")
            page.set_viewport_size({"width":390,"height":844})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.locator("summary").click()
            expect(page.get_by_text("The archive contains",exact=False)).to_be_visible()
            page.locator("summary").click()
            page.evaluate("scrollTo(0,0)")
            page.screenshot(path=OUT / "04-mobile.png", full_page=True)
            ctx.close()
            if capture:
                record(browser, url, scratch)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    assert not errors, errors
    print("PASS Edge: data load, reveal, teach, 2009 audit, reload, undo, manual selection, methods and 390px viewport. Zero console errors or page errors.")


def record(browser,url,scratch):
    import imageio_ffmpeg
    ctx=browser.new_context(viewport={"width":1440,"height":900},record_video_dir=scratch,
        record_video_size={"width":1440,"height":900},reduced_motion="reduce")
    page=ctx.new_page()
    page.goto(url)
    expect(page.locator("#recordId")).to_have_text("FM–281")
    page.evaluate("""() => {const el=document.createElement('div');el.id='captions';
        el.style.cssText='position:fixed;inset:auto 0 0;z-index:99;background:#102f30;color:#fff9ed;text-align:center;padding:15px 50px;font:600 23px/1.4 Segoe UI,Arial;border-top:3px solid #e8a171;pointer-events:none';document.body.append(el);document.body.style.paddingBottom='85px';}""")
    transcript=[]
    start=time.monotonic()
    def scene(text,delay=7):
        page.locator("#captions").evaluate("(el,t)=>el.textContent=t",text)
        transcript.append((time.monotonic()-start,text))
        page.wait_for_timeout(delay*1000)
    scene("This classifier gets 80% right while missing every chinstrap penguin. Can one field record change that?")
    page.locator("nav a[href='#audit']").click()
    scene("The same 119 birds from 2009 are scored every time. All 24 chinstraps are wrong.")
    page.locator("nav a[href='#workbench']").evaluate("a=>a.click()")
    scene("The training pool is separate. The model knows two birds and predicts from bill length and depth.")
    scene("Record 281 sits far from verified examples in a populated region. The model calls it an Adélie.")
    page.locator("#inspect").click()
    scene("Open the original field label. Scientists recorded a chinstrap. Opening the record alone leaves the model unchanged.")
    page.locator("#inspect").click()
    scene("Teach the label. The decision region changes immediately. The next suggested record comes from the updated model.")
    page.locator("nav a[href='#audit']").evaluate("a=>a.click()")
    scene("Now 16 of 24 chinstraps are recognized and the overall result is 103 of 119. Some other species got worse.")
    page.locator("#undo").click()
    scene("Undo the label to recover the baseline. Try a different bird and compare its effect on each species.")
    page.locator("summary").click()
    page.locator("summary").scroll_into_view_if_needed()
    scene("Explore the split, classifier and research source in Methods. The model runs entirely on your device.",6)
    video=page.video
    ctx.close()
    clip=Path(video.path())
    ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
    target=OUT/"flockmark-demo.mp4"
    subprocess.run([ffmpeg,"-hide_banner","-loglevel","error","-y","-i",str(clip),"-c:v","libx264",
        "-crf","21","-preset","fast","-pix_fmt","yuv420p","-movflags","+faststart",str(target)],check=True)
    (OUT/"DEMO_SCRIPT.md").write_text("# Caption transcript\n\n"+"\n\n".join(
        f"**{int(t)//60:02d}:{int(t)%60:02d}**  {line}" for t,line in transcript)+"\n",encoding="utf-8")
    print(f"Captioned recording: {target.name}, {target.stat().st_size:,} bytes")


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--capture",action="store_true")
    run(parser.parse_args().capture)
