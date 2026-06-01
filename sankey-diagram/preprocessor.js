/**
 Pre-processes the dataset.  There are a few parts to this process:

 1. First we want to assign layers. We find all the root nodes, those that have no target edges.
 */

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

export default function prepocess(toolkit) {

    const processed = new Map()
    const entries = new Map()
    const nodes = toolkit.getNodes()


    let currentLayer = nodes.filter(n => n.getTargetEdges().length === 0)
    currentLayer.forEach(root => {
        const size = computeSize(root, root.getSourceEdges())
        entries.set(root.id, {
            node:root,
            layer:0,
            size
        })
        root.data.height = size
        processed.set(root.id, true)
    })

    const layers = [ currentLayer ]

    while(processed.size < nodes.length) {

        debugger

        const candidates = new Set()
        let nextLayer = []
        // now iterate current layer and for each entry get its children. for each child
        // that only has parents that have already been processed, assign to the next layer.
        currentLayer.forEach(node => {
            const children = getChildren(node)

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
            nextLayer.push(child)
            processed.set(child.id, child)
        })


        layers.push(nextLayer)

        currentLayer = nextLayer
    }


    console.log(layers)

    alert("hey")


}
