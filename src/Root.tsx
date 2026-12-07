import {Composition} from 'remotion';
import {FisheyeMoire, fisheyeMoireDefaultProps} from './FisheyeMoire';

export const RemotionRoot = () => {
	return (
		<Composition
			id="FisheyeMoire"
			component={FisheyeMoire}
			durationInFrames={60}
			fps={30}
			width={1080}
			height={1102}
			defaultProps={fisheyeMoireDefaultProps}
		/>
	);
};
