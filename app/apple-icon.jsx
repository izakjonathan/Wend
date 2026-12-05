import {ImageResponse} from 'next/og';

export const size = {width:180,height:180};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',width:'100%',height:'100%',background:'#5737a0'}}>
      <svg width="124" height="124" viewBox="0 0 48 48" fill="none">
        <path d="M9.5 15.5 16 33 24 20.5 32 33 38.5 15.5" stroke="#fff5df" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </div>,
    size
  );
}
