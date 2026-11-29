import { MAP_ATTRIBUTION, MAP_CENTER, MAP_START_ZOOM, MAP_TILE_URL } from './map-config';
import { parcelRanks } from './use-parcel';
import { demoTaxis } from './trip-options';
import { TAXI_MARKER_IMAGE } from './taxi-marker-asset';

function scriptValue(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

/** The original OpenStreetMap basemap, shared by browser and Expo Go. */
export function createMapDocument(attributionTop = 150) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
  <style>html,body,#map{height:100%;width:100%;margin:0;background:#e5eff7;font-family:-apple-system,BlinkMacSystemFont,Arial,sans-serif}.leaflet-tile-pane{filter:saturate(.38) contrast(.91) brightness(1.05)}.leaflet-control-attribution{font-size:9px!important;background:#fffef9ed!important;max-width:100%}.leaflet-control-attribution a{color:#0b5497}.leaflet-bottom{bottom:auto;top:${attributionTop}px;right:16px}.rank-pin{display:flex;align-items:center;justify-content:center;width:42px;height:42px;box-sizing:border-box;background:#0b5497;border:3px solid #fffef9;border-radius:50%;box-shadow:0 3px 10px #142d4825;color:white}.user{display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:white;box-shadow:0 0 0 14px #0b54971c}.user span{width:20px;height:20px;border-radius:50%;background:#0b5497}.status{position:absolute;left:18px;right:18px;bottom:95px;padding:10px 13px;color:#365877;background:#fffef9ed;font-size:11px;line-height:1.5;border-radius:12px;z-index:1000}.status strong{display:block}.rank-pin:focus-visible{outline:3px solid #167ac6;outline-offset:4px}.user::before,.user::after{content:'';position:absolute;inset:0;box-sizing:border-box;border:2px solid #0b5497;border-radius:50%;background:#0b549716;pointer-events:none;animation:zilla-location-pulse 2.8s ease-out infinite}.user::after{animation-delay:1.4s}.user span{position:relative;z-index:1}@keyframes zilla-location-pulse{0%{transform:scale(1);opacity:.55}100%{transform:scale(3);opacity:0}}@media(prefers-reduced-motion:reduce){.user::before,.user::after{animation:none;opacity:0}}body.paused .user::before,body.paused .user::after{animation-play-state:paused}.taxi-marker{background:transparent;border:0}.taxi-marker::before{content:'';position:absolute;inset:1px;border-radius:50%;background:#fffef9d9;border:2px solid #0b5497;box-shadow:0 2px 12px #0b54974d;opacity:0;transition:opacity .2s;pointer-events:none}.taxi-marker.taxi-selected::before{opacity:1}.taxi-vehicle{position:relative;width:40px;height:40px;display:block;object-fit:contain;transform-origin:50% 50%;filter:drop-shadow(0 2px 2px #142d4840);transition:transform 1s ease-out;pointer-events:none}@media(prefers-reduced-motion:reduce){.taxi-vehicle{transition:none}}</style></head>
  <body><div id="map" aria-label="Zilla map with taxi routes and pickup stops"></div>
  <script>
  function send(data){if(window.ReactNativeWebView){window.ReactNativeWebView.postMessage(JSON.stringify(data));}else{window.parent.postMessage({zillaMap:true,...data},'*');}}
  function showError(){if(document.getElementById('status'))return;var box=document.createElement('div');box.id='status';box.className='status';box.setAttribute('role','status');box.textContent='Map tiles are unavailable. You can still explore ranks below.';document.body.appendChild(box);send({type:'error'});}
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
    var parcelRankData=${scriptValue(parcelRanks)};var parcelRankLayers=L.layerGroup().addTo(map);var parcelRanksVisible=false;var parcelSelectedRank='';
    function fitParcelRank(){if(!parcelRanksVisible||tripPreview)return;var anchor=livePoint||[-26.5333,29.9833];var closest=parcelRankData.find(function(rank){return rank.id===parcelSelectedRank;})||parcelRankData.slice().sort(function(a,b){return map.distance(anchor,[a.latitude,a.longitude])-map.distance(anchor,[b.latitude,b.longitude]);})[0];map.setView([closest.latitude,closest.longitude],14,{animate:false});map.panBy([0,map.getSize().y*.32],{animate:false});}
    window.zillaShowParcelRanks=function(visible,rankId){parcelSelectedRank=rankId||'';var previous=parcelRanksVisible;parcelRanksVisible=visible===true;parcelRankLayers.clearLayers();if(!visible){if(previous&&!tripPreview&&livePoint)map.setView(livePoint,15);return;}parcelRankData.forEach(function(rank){L.marker([rank.latitude,rank.longitude],{title:rank.name,icon:L.divIcon({className:'rank-pin',html:taxi,iconSize:[42,42],iconAnchor:[21,21]})}).bindTooltip(rank.name,{direction:'top'}).addTo(parcelRankLayers);});fitParcelRank();updateFleet();};
    var ranks=[];
    var taxi='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round"><path d="m5 15 2-9h10l2 9M4 15h16v5H4ZM8 6V4h8v2M8 16h1m6 0h1"/></svg>';
    var rankMarkers=[];
    ranks.forEach(function(rank){var rankMarker=L.marker([rank.lat,rank.lng],{title:rank.name,alt:rank.name,icon:L.divIcon({className:'rank-pin',html:taxi,iconSize:[42,42],iconAnchor:[21,21]})}).addTo(map).on('click',function(){send({type:'rank',id:rank.id});});rankMarkers.push(rankMarker);});
    var taxiMarkerImage=${scriptValue(TAXI_MARKER_IMAGE)};
    var fleetData=${scriptValue(demoTaxis)};var fleetMarkers={};var online=true;var tripPreview=null;var tripLayers=L.layerGroup().addTo(map);
    var samplePoint=[-26.2028,28.0388];var livePoint=null;var following=false;var accuracyCircle=null;
    var userMarker=L.marker(samplePoint,{title:'Your current location',interactive:false,icon:L.divIcon({className:'user',html:'<span></span>',iconSize:[28,28],iconAnchor:[14,14]})});
    window.zillaSetLocation=function(position){
      if(!position){if(livePoint&&!tripPreview)map.setView(center,${MAP_START_ZOOM});livePoint=null;following=false;if(map.hasLayer(userMarker))userMarker.remove();if(accuracyCircle){accuracyCircle.remove();accuracyCircle=null;}updateFleet();return;}
      if(!Number.isFinite(position.latitude)||!Number.isFinite(position.longitude)||Math.abs(position.latitude)>90||Math.abs(position.longitude)>180)return;
      var first=!livePoint;livePoint=[position.latitude,position.longitude];userMarker.setLatLng(livePoint);if(!map.hasLayer(userMarker))userMarker.addTo(map);
      if(accuracyCircle)accuracyCircle.remove();
      if(Number.isFinite(position.accuracy)&&position.accuracy>0)accuracyCircle=L.circle(livePoint,{radius:Math.min(position.accuracy,5000),color:'#0b5497',weight:1,opacity:.2,fillOpacity:.07,interactive:false}).addTo(map);
      updateFleet();
      if(parcelRanksVisible&&!tripPreview){fitParcelRank();following=false;return;}
      if(first&&!tripPreview){following=true;map.setView(livePoint,${MAP_START_ZOOM});}else if(following&&!tripPreview){map.panTo(livePoint,{animate:true});}
    };
    function point(p){return [p.latitude,p.longitude];}
    function fitTrip(){if(!tripPreview)return;var p=tripPreview;var points=[point(p.start),point(p.pickup)];if(p.rankAccess&&p.routeCoordinates)points=points.concat(p.routeCoordinates.map(point));if(p.stage==='walk'&&p.tracking)points.push(point(p.tracking.position));if(p.stage==='overview'&&p.end){points.push(point(p.end));if(p.dropoff)points.push(point(p.dropoff));if(p.terminus)points.push(point(p.terminus));}map.fitBounds(L.latLngBounds(points),{paddingTopLeft:[38,155],paddingBottomRight:[38,map.getSize().y*(p.rankAccess?.46:p.mode==='long-distance'?.67:p.stage==='overview'?.60:.55)],maxZoom:17,animate:false});}
    window.zillaSetTrip=function(preview){
      if(!preview&&!tripPreview)return;
      if(preview&&tripPreview&&preview.stage==='walk'&&tripPreview.stage==='walk'&&preview.selectedId===tripPreview.selectedId&&JSON.stringify(preview.start)===JSON.stringify(tripPreview.start)&&JSON.stringify(preview.pickup)===JSON.stringify(tripPreview.pickup)){tripPreview=preview;updateFleet();return;}
      tripLayers.clearLayers();tripPreview=preview;following=false;
      rankMarkers.forEach(function(marker){if(preview){marker.remove();}else if(!map.hasLayer(marker)){marker.addTo(map);}});
      if(!preview){if(livePoint){following=true;map.setView(livePoint,15);}updateFleet();return;}
      var p=preview;var start=point(p.start),pickup=point(p.pickup),corner=[p.start.latitude,p.pickup.longitude];
      if(p.mode==='long-distance'){
        if(p.rankAccess){if(p.routeCoordinates&&p.routeCoordinates.length>1)L.polyline(p.routeCoordinates.map(point),{color:'#0b5497',weight:5,opacity:.85}).addTo(tripLayers);L.circleMarker(start,{radius:8,color:'white',weight:3,fillColor:'#0b5497',fillOpacity:1}).addTo(tripLayers);}
        L.marker(pickup,{title:p.rankName||'Departure taxi rank',icon:L.divIcon({className:'rank-pin',html:taxi,iconSize:[42,42],iconAnchor:[21,21]})}).bindTooltip((p.rankName||'Departure taxi rank')+'',{permanent:true,direction:'top',offset:[0,-24]}).addTo(tripLayers);
        if(p.end){L.polyline([pickup,point(p.end)],{color:'#0b5497',weight:4,opacity:.55,dashArray:'8 9'}).addTo(tripLayers);L.circleMarker(point(p.end),{radius:8,color:'white',weight:3,fillColor:'#142d48',fillOpacity:1}).bindTooltip(p.finalDestination,{direction:'top'}).addTo(tripLayers);}
        updateFleet();fitTrip();return;
      }
      L.polyline([start,corner,pickup],{color:'#0b5497',weight:5,dashArray:'3 10',lineCap:'round'}).addTo(tripLayers);
      L.circleMarker(start,{radius:8,color:'white',weight:3,fillColor:'#0b5497',fillOpacity:1}).addTo(tripLayers);
      L.marker(pickup,{title:'Pickup stop',icon:L.divIcon({className:'rank-pin',html:taxi,iconSize:[42,42],iconAnchor:[21,21]})}).bindTooltip('Pickup · '+p.walkMinutes+' min walk',{permanent:true,direction:'top',offset:[0,-24]}).addTo(tripLayers);
      if(p.stage==='overview'&&p.end){
        var end=point(p.end),dropoff=p.dropoff?point(p.dropoff):end;
        L.polyline([pickup,dropoff],{color:'#0b5497',weight:4,opacity:.7}).addTo(tripLayers);
        if(p.terminus){var terminus=point(p.terminus);if(terminus[0]!==dropoff[0]||terminus[1]!==dropoff[1])L.polyline([dropoff,terminus],{color:'#0b5497',weight:3,opacity:.35,dashArray:'8 9'}).addTo(tripLayers);L.circleMarker(terminus,{radius:6,color:'white',weight:2,fillColor:'#6c8ca7',fillOpacity:1}).bindTooltip('Taxi final stop: '+p.finalDestination,{direction:'top'}).addTo(tripLayers);}
        if(p.arrivalWalkMetres>0){L.polyline([dropoff,end],{color:'#357d70',weight:4,dashArray:'3 9'}).addTo(tripLayers);L.circleMarker(dropoff,{radius:7,color:'white',weight:3,fillColor:'#0b5497',fillOpacity:1}).bindTooltip('Get off here · '+p.arrivalWalkMinutes+' min walk to your destination',{direction:'top'}).addTo(tripLayers);}
        L.circleMarker(end,{radius:8,color:'white',weight:3,fillColor:'#142d48',fillOpacity:1}).bindTooltip(p.arrivalWalkMetres===0?'Get off at your destination':'Your destination',{direction:'top'}).addTo(tripLayers);
      }
      if(p.stage==='walk'&&p.tracking)L.polyline([point(p.tracking.position),pickup],{color:'#0b5497',weight:4,opacity:.5}).addTo(tripLayers);
      updateFleet();fitTrip();
    };
    function fleetPoint(item,now){
      if(tripPreview&&tripPreview.stage==='walk'&&tripPreview.selectedId===item.id&&tripPreview.tracking)return point(tripPreview.tracking.position);
      var anchor=tripPreview?point(tripPreview.start):livePoint;if(!anchor)return null;
      var base=[anchor[0]+item.offset[0]*2.5,anchor[1]+item.offset[1]*2.5];
      if(item.status==='scheduled')return base;
      var t=now/25000+fleetData.indexOf(item)*2;return [base[0]+Math.sin(t)*.00035,base[1]+Math.cos(t)*.00035];
    }
    function updateFleet(){
      fleetData.forEach(function(item){
        var selected=!!tripPreview&&tripPreview.selectedId===item.id;var visible=!parcelRanksVisible&&tripPreview?.mode!=='long-distance'&&!!(tripPreview||livePoint)&&(item.status==='live'||selected);var marker=fleetMarkers[item.id];
        if(!visible){if(marker)marker.remove();return;}
        var coordinates=fleetPoint(item,Date.now());
        if(!marker){marker=L.marker(coordinates,{interactive:false,title:item.name,icon:L.divIcon({className:'taxi-marker',html:'<img class="taxi-vehicle" src="'+taxiMarkerImage+'" alt="" draggable="false">',iconSize:[40,40],iconAnchor:[20,20]})});marker.zillaHeading=0;fleetMarkers[item.id]=marker;}
        var previous=marker.zillaPoint;
        if(previous){var dx=(coordinates[1]-previous[1])*Math.cos(coordinates[0]*Math.PI/180),dy=coordinates[0]-previous[0];if(Math.abs(dx)+Math.abs(dy)>1e-10){var heading=Math.atan2(dx,dy)*180/Math.PI;var change=(((heading-marker.zillaHeading)%360+540)%360)-180;marker.zillaHeading+=change;}}
        marker.zillaPoint=coordinates;marker.setLatLng(coordinates);marker.setZIndexOffset(selected?1000:0);
        if(!map.hasLayer(marker))marker.addTo(map);
        var element=marker.getElement();if(element){element.classList.toggle('taxi-selected',selected);var image=element.querySelector('.taxi-vehicle');if(image)image.style.transform='rotate('+marker.zillaHeading+'deg)';}
        marker.unbindTooltip();if(selected)marker.bindTooltip(item.plate,{permanent:true,direction:'top',offset:[0,-24]});
      });
    }
    window.zillaSetOnline=function(value){online=value!==false;document.body.classList.toggle('paused',!online||document.hidden);};
    document.addEventListener('visibilitychange',function(){document.body.classList.toggle('paused',!online||document.hidden);});
    var fleetTimer=setInterval(function(){if(online&&!document.hidden)updateFleet();},1200);
    window.addEventListener('unload',function(){clearInterval(fleetTimer);});
    map.on('dragstart',function(){following=false;});
    window.zillaRecenter=function(){following=!!livePoint;map.flyTo(livePoint||center,${MAP_START_ZOOM});};
    window.addEventListener('message',function(event){if(event.source!==window.parent)return;if(event.data&&event.data.type==='zilla-parcel-ranks')window.zillaShowParcelRanks(event.data.visible,event.data.rankId);if(event.data&&event.data.type==='zilla-recenter')window.zillaRecenter();if(event.data&&event.data.type==='zilla-location')window.zillaSetLocation(event.data.position);if(event.data&&event.data.type==='zilla-online')window.zillaSetOnline(event.data.online);if(event.data&&event.data.type==='zilla-trip')window.zillaSetTrip(event.data.trip);});
    window.addEventListener('resize',function(){map.invalidateSize();if(parcelRanksVisible)fitParcelRank();else fitTrip();});
    send({type:'ready'});
  } catch(error) { showError(); }
  </script></body></html>`;
}
