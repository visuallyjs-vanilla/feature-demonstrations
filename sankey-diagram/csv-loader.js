export const CSV = "csv"

export const csvParser = (csv, toolkit, parameters) => {

    const nodesFound = new Map()
    let firstLineIgnored = false

    csv.split('\n').forEach(line => {

        if(firstLineIgnored) {

            const [source, target, value] = line.split(",")
            if (!nodesFound.has(source)) {
                nodesFound.set(source, toolkit.addNode({id: source, color: "green", width:50, height:50}))
            }
            if (!nodesFound.has(target)) {
                nodesFound.set(target, toolkit.addNode({id: target, color: "blue", width:50, height:50}))
            }

            toolkit.addEdge({source, target, data: {value:parseFloat(value)}})

            // it would also be possible here to precompute the size of edges going in/out for
            // each node, but i want to keep that separate and not conflate it with the CSV datasource.
            // the Sankey should be able to work on any dataset.
        }

        firstLineIgnored = true
    })



}
