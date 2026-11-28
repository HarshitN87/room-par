import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * Merges static child meshes sharing the same material and shadow flags into single
 * GPU buffers relative to `root`, slashing WebGL draw calls without losing mesh detail.
 */
export function mergeStaticMeshes(root, { skipObjects = new Set(), disposeOriginals = true } = {}) {
    root.updateWorldMatrix(true, true)
    const invRootMatrix = root.matrixWorld.clone().invert()
    const tempMatrix = new THREE.Matrix4()

    const isSkipped = (obj) => {
        let cur = obj
        while (cur && cur !== root) {
            if (skipObjects.has(cur)) return true
            cur = cur.parent
        }
        return false
    }

    const buckets = new Map()
    const toRemove = []

    root.traverse((child) => {
        if (!child.isMesh || !child.visible) return
        if (isSkipped(child)) return
        if (Array.isArray(child.material) || !child.material || !child.geometry) return
        if (child.material.visible === false) return

        const key = `${child.material.uuid}|${child.castShadow ? 1 : 0}|${child.receiveShadow ? 1 : 0}`
        if (!buckets.has(key)) {
            buckets.set(key, {
                material: child.material,
                castShadow: child.castShadow,
                receiveShadow: child.receiveShadow,
                entries: []
            })
        }

        tempMatrix.multiplyMatrices(invRootMatrix, child.matrixWorld)
        buckets.get(key).entries.push({
            mesh: child,
            matrix: tempMatrix.clone()
        })
        toRemove.push(child)
    })

    for (const bucket of buckets.values()) {
        if (bucket.entries.length <= 1) continue

        const mat = bucket.material
        const needsColor = Boolean(mat.vertexColors)
        const needsUv1 = Boolean(mat.aoMap)
        const prepared = []

        for (const { mesh, matrix } of bucket.entries) {
            let geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
            geo.applyMatrix4(matrix)

            if (!geo.attributes.normal) geo.computeVertexNormals()

            if (!geo.attributes.uv && geo.attributes.position) {
                const count = geo.attributes.position.count
                geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2))
            }

            if (needsColor) {
                if (!geo.attributes.color) {
                    const count = geo.attributes.position.count
                    const fill = new Float32Array(count * 3)
                    fill.fill(1)
                    geo.setAttribute('color', new THREE.BufferAttribute(fill, 3))
                }
            } else if (geo.attributes.color) {
                geo.deleteAttribute('color')
            }

            if (needsUv1) {
                if (!geo.attributes.uv1 && geo.attributes.uv) {
                    geo.setAttribute('uv1', geo.attributes.uv.clone())
                }
            } else if (geo.attributes.uv1) {
                geo.deleteAttribute('uv1')
            }

            // Strip any stray custom attributes so mergeGeometries never rejects a batch
            for (const attrName of Object.keys(geo.attributes)) {
                if (
                    attrName !== 'position' &&
                    attrName !== 'normal' &&
                    attrName !== 'uv' &&
                    !(needsColor && attrName === 'color') &&
                    !(needsUv1 && attrName === 'uv1')
                ) {
                    geo.deleteAttribute(attrName)
                }
            }

            prepared.push(geo)
        }

        const merged = mergeGeometries(prepared, false)
        for (const g of prepared) g.dispose()
        if (!merged) continue

        const mergedMesh = new THREE.Mesh(merged, mat)
        mergedMesh.castShadow = bucket.castShadow
        mergedMesh.receiveShadow = bucket.receiveShadow
        mergedMesh.name = 'mergedBatch'
        root.add(mergedMesh)

        for (const { mesh } of bucket.entries) {
            if (mesh.parent) mesh.parent.remove(mesh)
            if (disposeOriginals && mesh.geometry) {
                mesh.geometry.dispose()
            }
        }
    }
}
