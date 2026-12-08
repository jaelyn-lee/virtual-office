let ready;
export function loadYouTube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!ready) ready = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = setTimeout(() => {ready=null;script.remove();reject(new Error('YouTube could not load. Try listening again.'));}, 15000);
    window.onYouTubeIframeAPIReady = () => {clearTimeout(timeout);resolve(window.YT);};
    script.src='https://www.youtube.com/iframe_api';
    script.onerror=()=>{clearTimeout(timeout);ready=null;script.remove();reject(new Error('YouTube could not load. Check your connection.'));};
    document.head.append(script);
  });
  return ready;
}
