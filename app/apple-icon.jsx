import {ImageResponse} from 'next/og';

export const size = {width:180,height:180};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',width:'100%',height:'100%',background:'#5737a0'}}>
      <svg width="124" height="124" viewBox="0 0 48 48" fill="none">
        <path d="M12 36V12h12v12h12V12M12 24h12v12h12" stroke="#fff5df" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </div>,
    size
  );
}
