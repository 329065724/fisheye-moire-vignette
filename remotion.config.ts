import {Config} from '@remotion/cli/config';

// 入口文件：命令行不传入口时使用它
Config.setEntryPoint('./src/index.ts');

// 帧图像格式：jpeg 最快；需要透明通道时改成 png
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);

// 允许覆盖已存在的输出文件
Config.setOverwriteOutput(true);
