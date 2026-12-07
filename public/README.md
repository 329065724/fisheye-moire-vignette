# public/

把视频要用的素材放这里：图片、音频、视频、字体文件。

引用方式：

```tsx
import {staticFile} from 'remotion';
import {Audio, Video} from '@remotion/media';

<Audio src={staticFile('music.mp3')} />;
<Video src={staticFile('clip.mp4')} />;
```

不要用相对路径直接引用 `public/` 里的文件，渲染时素材会被打包，必须走 `staticFile()`。
