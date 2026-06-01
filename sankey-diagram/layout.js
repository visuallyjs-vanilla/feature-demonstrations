import { AbstractLayout, CrossingStage } from '@visuallyjs/browser-ui';

function computeSize(node, edges) {
    return edges.reduce((acc,edge) => acc + edge.data.value, 0)
}

function getChildren(node) {
    const m = {}
    node.getSourceEdges().forEach(edge => {
        m[edge.target.id] = edge.target
    })
    return Object.values(m)
}

function getParents(node) {
    const m = {}
    node.getTargetEdges().forEach(edge => {
        m[edge.source.id] = edge.source
    })
    return Object.values(m)
}

function computeLayerSize(layer, nodePadding) {
    return layer.reduce((acc, e) => {
        return e.size.h + acc
    }, 0) + (nodePadding * (layer.length - 1))
}

export function preprocess(toolkit, nodeWidth, nodePadding, height) {

    const processed = new Map()
    const nodes = toolkit.getNodes()
    let maxLayerSize = -Infinity
    let maxLayerIndex = -1

    const layers = []


    function finaliseLayer(layer) {
        const layerSize = computeLayerSize(layer, nodePadding)
        if (layerSize > maxLayerSize) {
            maxLayerSize = layerSize
            maxLayerIndex = layers.length
        }
        layers.push({entries:layer, size:layerSize} )
    }


    let currentLayer = nodes.filter(n => n.getTargetEdges().length === 0).map(n => {

        const edges = n.getSourceEdges()
        const size = computeSize(n, edges)
        n.data.height = size
        n.data.width = nodeWidth

        processed.set(n.id, true)

        return {
            offset:0,
            obj:n,
            size:{w:nodeWidth, h:size},
            layer:0,
            id:n.id,
            type:"root",
            vertexSet:null,
            edges
        }
    })

    currentLayer.sort((a,b) => b.edges.length - a.edges.length)

    finaliseLayer(currentLayer)


    while(processed.size < nodes.length) {

        const candidates = new Set()
        let nextLayer = []
        // now iterate current layer and for each entry get its children. for each child
        // that only has parents that have already been processed, assign to the next layer.
        currentLayer.forEach(entry => {
            const children = getChildren(entry.obj)

            children.forEach(child => {
                if (!processed.has(child.id)) {
                    const hasUnprocessedParents = getParents(child).find(p => !processed.has(p.id))
                    if (!hasUnprocessedParents) {
                        candidates.add(child)
                    }
                }
            })
        })
        Array.from(candidates).forEach(child => {
            const size = computeSize(child, child.getTargetEdges())
            child.data.height = size
            child.data.width = nodeWidth
            //nextLayer.push(child)
            nextLayer.push({
                offset:0,
                obj:child,
                size:{w:nodeWidth, h:size},
                id:child.id,
                vertexSet:null,
                layer:layers.length,
                type:""
            })
            processed.set(child.id, true)
        })

        finaliseLayer(nextLayer)

        // const layerSize = computeLayerSize(nextLayer, nodePadding)
        // maxLayerSize = Math.max(layerSize, maxLayerSize)
        // layers.push({entries:nextLayer, size:layerSize})

        currentLayer = nextLayer
    }

    function _areConnected(e1, e2) {
        return e1.obj.getSourceEdges().find(e => e.target.id === e2.obj.id) ||
            e1.obj.getTargetEdges().find(e => e.source.id === e2.obj.id)
    }

    //
    const cs = new CrossingStage({layers},
        (ordering, layerIndex, entry) => {
            const out = []
            for (let i = 0; i < layers[layerIndex].entries.length; i++) {


                if (_areConnected(layers[layerIndex].entries[i], entry)) {
                    out.push([ layers[layerIndex].entries[i], i ])
                }
            }

          //  console.log("get adjacent entries", entry.id, out)
            return out
        })
    //
    cs.execute()
    console.log("crossings ", cs.totalCrossings)
    //
    // console.log()
    const biggestLayer = layers[maxLayerIndex]
    const biggerLayerPadding = nodePadding * (biggestLayer.entries.length - 1)
    const biggerLayerSize = biggerLayerPadding + maxLayerSize
    const scale = height === -1 ? 1 : height / biggerLayerSize

    //const scale = height === -1 ? 1 : height / maxLayerSize

    console.log("scale is ", scale)
    for(let i = 0;i < layers.length; i++) {
        const layer = layers[i]
        const layerSize = layer.size + (nodePadding * layer.entries.length - 1)
        layer.offset = i === maxLayerIndex ? 0 : (biggerLayerSize - layerSize) / 2
        layer.entries.forEach(e => {
            e.size.h *= scale
            e.obj.data.height *= scale
        })
    }

    // layers.forEach(l => {
    //     //l.offset = (maxLayerSize - l.size.h) / 2
    //     l.entries.forEach(e => {
    //         e.size.h *= scale
    //         e.obj.data.height *= scale
    //     })
    // })

    return {layers, scale}


}

export default class SankeyLayout extends AbstractLayout {

    static type = "Sankey"
    type = SankeyLayout.type

    _layers

    _nodeWidth
    _nodePadding
    _align
    _height

    _scale

    constructor(params) {
        super(params)
        // this._layers = params.layers
        this._scale = params.scale
    }

    begin(model, getPosition, setPosition, sizes, params) {

        params = params || {}
        this._align = params.align || "left"
        this._nodeWidth = params.nodeWidth || 15
        this._nodePadding = params.nodePadding || 10
        this._height = params.height || -1

        const ls = preprocess(model, this._nodeWidth, this._nodePadding, this._height)
        this._layers = ls.layers
        this._scale = ls.scale
    }

    step(model, getPosition, setPosition) {

        let x = 0, y = 0
        this._layers.forEach(layer => {
            //y = layer.offset
            layer.entries.forEach(entry => {
                setPosition(entry.id, x, y)
                //y += node.data.height + this._nodePadding
                y += entry.size.h + this._nodePadding
            })

            x += 130
            y = 0
        })

        this.done = true
    }

    end(model) {
        this._processEdges(model)
    }

    getDefaultParameters() {
        return {align:"left"}
    }


    reset() {}

    _processEdges(model) {
        // now we want to assign the location of edges. each layer consists of a set of nodes which are the source for
        // one or more edges. The width of each edge corresponds to the amount the edge represents (stored on the edge
        // as the 'value'), and on a given node the value of all of the edges when combined will match the height of the node.
        // the edges need to be stacked on the node.
        for (let i = 0; i < this._layers.length; i++) {
            const layer = this._layers[i]
            layer.entries.forEach(entry => {

                const entryHeight = entry.size.h / this._scale
                let y = 0
                if (entry.edges != null) {
                    for (let e = 0; e < entry.edges.length; e++) {
                        const edgeCenter = y + (entry.edges[e].data.value / 2)
                        debugger
                        entry.edges[e].anchors = {
                            source:{y:edgeCenter / entryHeight, x:1, ox:1, oy:0}
                        }

                        y += entry.edges[e].data.value
                    }
                }

            })
        }

        debugger
    }
}
