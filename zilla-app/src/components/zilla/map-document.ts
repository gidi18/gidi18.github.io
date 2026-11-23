import { MAP_ATTRIBUTION, MAP_CENTER, MAP_START_ZOOM, MAP_TILE_URL } from './map-config';
import { ranks } from './sample-data';

function scriptValue(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

/** The original OpenStreetMap basemap, shared by browser and Expo Go. */
export function createMapDocument(attributionTop = 150) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
  <style>html,body,#map{height:100%;width:100%;margin:0;background:#e5eff7;font-family:-apple-system,BlinkMacSystemFont,Arial,sans-serif}.leaflet-tile-pane{filter:saturate(.38) contrast(.91) brightness(1.05)}.leaflet-control-attribution{font-size:9px!important;background:#fffef9ed!important;max-width:100%}.leaflet-control-attribution a{color:#0b5497}.leaflet-bottom{bottom:auto;top:${attributionTop}px;right:16px}.rank-pin{display:flex;align-items:center;justify-content:center;width:42px;height:42px;box-sizing:border-box;background:#0b5497;border:3px solid #fffef9;border-radius:50%;box-shadow:0 3px 10px #142d4825;color:white}.user{display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:white;box-shadow:0 0 0 14px #0b54971c}.user span{width:20px;height:20px;border-radius:50%;background:#0b5497}.status{position:absolute;left:18px;right:18px;bottom:95px;padding:10px 13px;color:#365877;background:#fffef9ed;font-size:11px;line-height:1.5;border-radius:12px;z-index:1000}.status strong{display:block}.rank-pin:focus-visible{outline:3px solid #167ac6;outline-offset:4px}</style></head>
  <body><div id="map" aria-label="Zilla map with demo taxi routes and pickup stops"></div>
  <script>
  function send(data){if(window.ReactNativeWebView){window.ReactNativeWebView.postMessage(JSON.stringify(data));}else{window.parent.postMessage({zillaMap:true,...data},'*');}}
  function showError(){if(document.getElementById('status'))return;var box=document.createElement('div');box.id='status';box.className='status';box.setAttribute('role','status');box.textContent='Map tiles are unavailable. You can still explore sample ranks below.';document.body.appendChild(box);send({type:'error'});}
  </script>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" onerror="showError()"></script>
  <script>
  try {
    var center=${scriptValue([MAP_CENTER[1], MAP_CENTER[0]])};
    var map=L.map('map',{zoomControl:false,scrollWheelZoom:false,attributionControl:true}).setView(center,${MAP_START_ZOOM});
    map.attributionControl.setPrefix(false);
    var tiles=L.tileLayer(${scriptValue(MAP_TILE_URL)},{maxZoom:19,attribution:${scriptValue(MAP_ATTRIBUTION)}}).addTo(map);
    var loaded=false;
    var timer=setTimeout(function(){if(!loaded)showError();},12000);
    tiles.on('tileload',function(){loaded=true;clearTimeout(timer);document.getElementById('status')?.remove();});
    var ranks=${scriptValue(ranks)};
    var taxi='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round"><path d="m5 15 2-9h10l2 9M4 15h16v5H4ZM8 6V4h8v2M8 16h1m6 0h1"/></svg>';
    var rankMarkers=[];
    ranks.forEach(function(rank){var rankMarker=L.marker([rank.lat,rank.lng],{title:rank.name,alt:rank.name,icon:L.divIcon({className:'rank-pin',html:taxi,iconSize:[42,42],iconAnchor:[21,21]})}).addTo(map).on('click',function(){send({type:'rank',id:rank.id});});rankMarkers.push(rankMarker);});
    var tripPreview=null;var tripLayers=L.layerGroup().addTo(map);
    var samplePoint=[-26.2028,28.0388];var livePoint=null;var following=false;var accuracyCircle=null;
    var userMarker=L.marker(samplePoint,{title:'Your current location',interactive:false,icon:L.divIcon({className:'user',html:'<span></span>',iconSize:[28,28],iconAnchor:[14,14]})});
    window.zillaSetLocation=function(position){
      if(!position){if(livePoint&&!tripPreview)map.setView(center,${MAP_START_ZOOM});livePoint=null;following=false;if(map.hasLayer(userMarker))userMarker.remove();if(accuracyCircle){accuracyCircle.remove();accuracyCircle=null;}return;}
      if(!Number.isFinite(position.latitude)||!Number.isFinite(position.longitude)||Math.abs(position.latitude)>90||Math.abs(position.longitude)>180)return;
      var first=!livePoint;livePoint=[position.latitude,position.longitude];userMarker.setLatLng(livePoint);if(!map.hasLayer(userMarker))userMarker.addTo(map);
      if(accuracyCircle)accuracyCircle.remove();
      if(Number.isFinite(position.accuracy)&&position.accuracy>0)accuracyCircle=L.circle(livePoint,{radius:Math.min(position.accuracy,5000),color:'#0b5497',weight:1,opacity:.2,fillOpacity:.07,interactive:false}).addTo(map);
      if(first&&!tripPreview){following=true;map.setView(livePoint,${MAP_START_ZOOM});}else if(following&&!tripPreview){map.panTo(livePoint,{animate:true});}
    };
    function point(p){return [p.latitude,p.longitude];}
    function fitTrip(){if(!tripPreview)return;var p=tripPreview;var points=[point(p.start),point(p.pickup)];if(p.stage!=='walk'&&p.end)points.push(point(p.end));map.fitBounds(L.latLngBounds(points),{paddingTopLeft:[38,155],paddingBottomRight:[38,map.getSize().y*(p.stage==='walk'?.41:.61)],maxZoom:17,animate:false});}
    window.zillaSetTrip=function(preview){
      if(!preview&&!tripPreview)return;
      tripLayers.clearLayers();tripPreview=preview;following=false;
      rankMarkers.forEach(function(marker){if(preview){marker.remove();}else if(!map.hasLayer(marker)){marker.addTo(map);}});
      if(!preview){if(livePoint){following=true;map.setView(livePoint,15);}return;}
      var p=preview;var start=point(p.start),pickup=point(p.pickup),corner=[p.start.latitude,p.pickup.longitude];
      L.polyline([start,corner,pickup],{color:'#0b5497',weight:5,dashArray:'3 10',lineCap:'round'}).addTo(tripLayers);
      L.circleMarker(start,{radius:8,color:'white',weight:3,fillColor:'#0b5497',fillOpacity:1}).addTo(tripLayers);
      L.marker(pickup,{title:'Demo pickup stop',icon:L.divIcon({className:'rank-pin',html:taxi,iconSize:[42,42],iconAnchor:[21,21]})}).bindTooltip('Demo pickup · '+p.walkMinutes+' min walk',{permanent:true,direction:'top',offset:[0,-24]}).addTo(tripLayers);
      if(p.stage!=='walk'&&p.end){L.polyline([pickup,point(p.end)],{color:'#0b5497',weight:4,opacity:.45,dashArray:'8 9'}).addTo(tripLayers);L.circleMarker(point(p.end),{radius:8,color:'white',weight:3,fillColor:'#142d48',fillOpacity:1}).bindTooltip('Destination',{direction:'top'}).addTo(tripLayers);}
      fitTrip();
    };
    map.on('dragstart',function(){following=false;});
    window.zillaRecenter=function(){following=!!livePoint;map.flyTo(livePoint||center,${MAP_START_ZOOM});};
    window.addEventListener('message',function(event){if(event.source!==window.parent)return;if(event.data&&event.data.type==='zilla-recenter')window.zillaRecenter();if(event.data&&event.data.type==='zilla-location')window.zillaSetLocation(event.data.position);if(event.data&&event.data.type==='zilla-trip')window.zillaSetTrip(event.data.trip);});
    window.addEventListener('resize',function(){map.invalidateSize();fitTrip();});
    send({type:'ready'});
  } catch(error) { showError(); }
  </script></body></html>`;
}
