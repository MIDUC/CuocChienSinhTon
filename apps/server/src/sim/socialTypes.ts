/** Dữ liệu xã hội thuần số nguyên; không chứa cá thể tham chiếu hay cấu hình gene tĩnh. */
export type SocialPolicy="balanced"|"cooperate"|"wild";
export interface SpeciesRelation{
  tileA:number;tileB:number;a:number;b:number;bond:number;tension:number;meetings:number;shared:number;trade:number;huntsA:number;huntsB:number;lastTick:number;
}
export interface SocialGroup{
  tileId:number;speciesId:number;count:number;leaderId:number|null;cohesion:number;morale:number;hungry:number;young:number;
  workers:number;guards:number;carers:number;shared:number;workBonus:number;births:number;deaths:number;
}
export interface SocialEvent{seq:number;tick:number;tileId:number;kind:"leader"|"share"|"trade"|"hunt"|"rivalry"|"parasite"|"migration"|"birth";a:number;b:number|null;amount:number;unitId:number|null}
export interface SocialState{policy:SocialPolicy;migration:boolean;nextEvent:number;relations:Map<string,SpeciesRelation>;groups:SocialGroup[];events:SocialEvent[]}
export interface HuntSocialContext{attackBonus:Map<number,number>;preySafety:Map<number,number>;pairSafety:Map<string,number>;predation:Map<string,number>}
export const relationKey=(tileA:number,a:number,tileB:number,b:number)=>a<b||a===b&&tileA<tileB?`${tileA}:${a}/${tileB}:${b}`:`${tileB}:${b}/${tileA}:${a}`;
export const pairKey=(a:number,b:number)=>a<b?`${a}:${b}`:`${b}:${a}`;
export const emptySocial=():SocialState=>({policy:"balanced",migration:true,nextEvent:1,relations:new Map(),groups:[],events:[]});
