/*
From Uiverse.io by dexter-st - https://uiverse.io/dexter-st/slippery-bird-76
MIT License, Copyright (c) dexter-st
*/
import { useId } from 'react';
import { BRAND_NAME } from '../../config/brand';

/**
 * Decorative holographic box-office ticket adapted from Uiverse (dexter-st) into
 * CrowdLine tokens: ticket yellow accent with warm light sheen, cutouts, serrated
 * perforations, CSS barcode, and ADMIT ONE / BRAND_NAME text only.
 */
export function HolographicTicket() {
  const filterId = useId().replace(/:/g, '');

  return (
    <div aria-hidden="true" className="holo-ticket mx-auto select-none">
      <div className="holo-ticket-header">
        <span>ADMIT ONE</span>
        <span className="holo-ticket-scissor" aria-hidden="true">
          &#9985;
        </span>
      </div>

      <div className="holo-ticket-body">
        <span className="holo-ticket-brand">{BRAND_NAME}</span>
      </div>

      <div className="holo-ticket-footer">
        <div data-testid="auth-ticket-barcode" className="holo-ticket-barcode-wrap">
          <div className="holo-ticket-barcode" />
        </div>
      </div>

      <div className="holo-ticket-bg holo-ticket-surface" style={{ filter: `url(#${filterId})` }} />

      <svg className="holo-ticket-filter" aria-hidden="true">
        <filter id={filterId}>
          <feTurbulence result="noise" numOctaves="3" baseFrequency="0.7" type="fractalNoise" />
          <feSpecularLighting
            in="noise"
            result="specular"
            lightingColor="#fffffc"
            specularExponent="25"
            specularConstant="0.7"
            surfaceScale="0.15"
          >
            <fePointLight z="210" y="100" x="100" />
          </feSpecularLighting>
          <feComposite result="noise2" operator="in" in="specular" in2="SourceGraphic" />
          <feBlend mode="screen" in2="noise2" in="SourceGraphic" />
        </filter>
      </svg>
    </div>
  );
}
