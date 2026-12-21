namespace NoteeBox.Desktop.Sync;

internal static class DrivePage
{
    internal static string Render(bool success, string language, string nonce)
    {
        bool ru = language == "ru";
        var title = success ? (ru ? "Вход выполнен" : "You're signed in")
            : (ru ? "Не удалось войти" : "Sign-in failed");
        var subtitle = success ? (ru ? "Вернитесь в NoteeBox.<br>Эту вкладку можно закрыть." :
            "Return to NoteeBox.<br>You can close this tab.")
            : (ru ? "Вернитесь в NoteeBox, чтобы проверить причину и повторить вход." :
                "Return to NoteeBox to check what happened and try again.");
        return $$$"""
        <!doctype html>
        <html lang="{{{(ru ? "ru" : "en")}}}">
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <meta name="color-scheme" content="light dark">
        <title>{{{title}}} · NoteeBox</title>
        <script nonce="{{{nonce}}}">history.replaceState(null,"","/")</script>
        <style nonce="{{{nonce}}}">
        :root{--bg:#f4f7ff;--ink:#121e41;--muted:#465579;--main:#244eeb;--fold:#89a4ff;--paper:#fff;--error:#ac2c42}
        @media(prefers-color-scheme:dark){
          :root{--bg:#101831;--ink:#f0f4ff;--muted:#b1bdde;--main:#91a9ff;--fold:#5272f2;--paper:#16203b;--error:#ffa1af}
        }
        *{box-sizing:border-box}
        body{margin:0;background:var(--bg);color:var(--ink);font-family:system-ui,"Segoe UI",sans-serif}
        main{position:relative;isolation:isolate;display:grid;align-content:center;justify-items:center;
          min-height:100vh;min-height:100svh;padding:clamp(28px,6vh,80px) 20px;overflow:hidden;text-align:center}
        main:before{content:"";position:absolute;inset:0;z-index:-1;
          background:radial-gradient(var(--muted) .85px,transparent 1px) center/22px 22px;opacity:.27;
          mask-image:radial-gradient(ellipse at center,transparent 12%,#000 85%)}
        .art{position:relative;width:min(64vw,47svh,580px);margin-bottom:clamp(24px,5vh,64px)}
        .mark{display:block;width:100%;fill:var(--main)}
        .wing{fill:var(--fold);transform-origin:center}
        .badge{position:absolute;bottom:2%;right:2%;border:clamp(4px,.75vmin,9px) solid var(--bg);
          width:25%;aspect-ratio:1;border-radius:50%;display:grid;place-items:center;
          background:var(--ink);color:var(--bg)}
        .badge svg{width:58%;stroke:currentColor;fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
        .error{background:var(--error)}
        h1{margin:0;font-size:clamp(30px,min(6vw,6vh),64px);letter-spacing:-.037em;line-height:1.12;text-wrap:balance}
        p{margin:16px 0 0;color:var(--muted);max-width:38ch;text-wrap:balance;line-height:1.55;font-size:clamp(16px,1.5vw,20px)}
        @media(prefers-reduced-motion:no-preference){
          .wing{animation:fold .8s cubic-bezier(.16,1,.3,1)}
          .badge svg{animation:draw .55s .22s ease-out backwards;stroke-dasharray:40}
          @keyframes fold{from{transform:scaleX(.65) skewY(-12deg)}}
          @keyframes draw{from{stroke-dashoffset:40}}
        }
        </style>
        <main>
          <div class="art">
            <svg class="mark" viewBox="0 0 64 64" role="img" aria-label="NoteeBox">
              <path class="wing" d="M2 47 20 32v27zM43 4l19 12-19 12z"/>
              <path d="M43 28 62 16v32L47 57 20 33 2 47V10L17 4z"/>
              <path class="wing" opacity=".36" d="M43 28 62 16v29z"/>
            </svg>
            <div class="badge {{{(success ? "" : "error")}}}" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="{{{(success ? "M4 12l5 5L20 6" : "M6 6l12 12M18 6 6 18")}}}"/></svg>
            </div>
          </div>
          <h1>{{{title}}}</h1>
          <p>{{{subtitle}}}</p>
        </main>
        </html>
        """;
    }
}
