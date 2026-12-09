package tech.hzsys.defcon1.staging;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.graphics.Insets;
import android.webkit.*;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import java.io.*;
import java.util.Collections;

public class FlightActivity extends Activity {
 private WebView view;
 private static final String HOST="defcon.invalid";
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
  FrameLayout root=new FrameLayout(this);
  view=new WebView(this);
  root.addView(view,new FrameLayout.LayoutParams(-1,-1));
  root.setOnApplyWindowInsetsListener((v,insets)->{
   if(Build.VERSION.SDK_INT>=30){
    Insets safe=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(safe.left,safe.top,safe.right,safe.bottom);
    return WindowInsets.CONSUMED;
   }
   v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
   return insets.consumeSystemWindowInsets();
  });
  setContentView(root);root.requestApplyInsets();
  view.getSettings().setJavaScriptEnabled(true);view.getSettings().setDomStorageEnabled(true);
  view.getSettings().setAllowFileAccess(false);view.getSettings().setAllowContentAccess(false);
  view.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  view.setWebChromeClient(new WebChromeClient());
  view.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return !"https".equals(r.getUrl().getScheme())||!HOST.equals(r.getUrl().getHost());}
   @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest req){
    String path=req.getUrl().getPath();
    if(!"GET".equals(req.getMethod())||!"https".equals(req.getUrl().getScheme())||!HOST.equals(req.getUrl().getHost())||path==null||path.contains("..")||path.contains("\\"))return missing();
    String name=path.equals("/")?"index.html":path.substring(1);
    String mime=name.endsWith(".mjs")||name.endsWith(".js")?"application/javascript":name.endsWith(".css")?"text/css":name.endsWith(".png")?"image/png":name.endsWith(".webp")?"image/webp":name.endsWith(".svg")?"image/svg+xml":name.endsWith(".html")?"text/html":name.endsWith(".webmanifest")?"application/manifest+json":name.endsWith(".txt")?"text/plain":"application/json";
    String encoding=mime.startsWith("image/")&&!mime.equals("image/svg+xml")?null:"UTF-8";
    try{return new WebResourceResponse(mime,encoding,200,"OK",Collections.singletonMap("Cache-Control","no-store"),getAssets().open("game/"+name));}catch(IOException e){return missing();}
   }
   private WebResourceResponse missing(){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,null);}
  });
  view.loadUrl("https://"+HOST+"/?layout=mobile");
 }
 @Override public void onPause(){if(view!=null){view.evaluateJavascript("window.dispatchEvent(new Event('blur'))",null);view.onPause();}super.onPause();}
 @Override public void onResume(){super.onResume();if(view!=null)view.onResume();}
 @Override public void onDestroy(){if(view!=null){view.destroy();view=null;}super.onDestroy();}
}
