import { newInstance, registerParser, Layouts,
    AnchorLocations, CONNECTOR_TYPE_CUBIC_BEZIER,
    EVENT_CLICK, EVENT_MOUSEENTER, EVENT_MOUSEOVER} from "@visuallyjs/browser-ui"

import { CSV, csvParser } from "./csv-loader";
//import preprocess from './preprocessor'
import SankeyLayout, {preprocess} from './layout'

export default function App() {

    const tk = newInstance()
    registerParser(CSV, csvParser)
    Layouts.register(SankeyLayout.type, SankeyLayout)

    function render(layers, scale) {
        tk.render(document.querySelector("#canvas"), {

            useSvgContainer:true,
            useModelForSizes:true,
            // elementsDraggable:false,
            fixedTransformOrigin:{x:0, y:0},

            consumeRightClick:false,

            layout:{
                type:SankeyLayout.type,
                options:{
                    height:600
                }
            },
            edges:{
                anchor:[AnchorLocations.Right, AnchorLocations.Left],
                connector:{
                    type:CONNECTOR_TYPE_CUBIC_BEZIER,
                    options:{
                        curviness:150
                    }
                }
            },
            view:{
                nodes:{
                    default:{
                        template:`<svg:g>
                        <svg:rect x="0" y="0" width="{{width}}" height="{{height}}" fill="{{color}}"/>
                        <svg:text fill="black" x="{{width/2}}" y="{{height/2}}" font-size="12" dominant-baseline="middle">{{id}}</svg:text>
                        </svg:g>`,
                        events:{
                            [EVENT_MOUSEOVER]:(p) => {
                                console.log(p)
                            }
                        }
                    }
                }
            }
        })
    }

    tk.load({
        type:CSV,
        url:"./sankey-energy-data.csv",
        onload:() => {
            const {layers, scale} = preprocess(tk, 15, 10, 600)
            render(layers, scale)
        }
    })






}
