import React, { useEffect, useMemo, useRef } from "react";
import * as d3 from "d3";
import { Network } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { SectionCard, EmptyState } from "./ui/EnterpriseUI";

export function NetworkNodeGraph({ txs }: { txs: any[] }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const svgRef = useRef<SVGSVGElement>(null);
  const simulationRef = useRef<d3.Simulation<any, any> | null>(null);

  const graphData = useMemo(() => {
    const safeTxs = Array.isArray(txs) ? txs : [];
    if (safeTxs.length === 0) {
      return { nodes: [], links: [] };
    }

    const nodes: any[] = [{ id: "Root", group: "root", label: "Aegis Registry" }];
    const links: any[] = [];
    const identityNodes = new Set<string>();
    const assetNodes = new Set<string>();
    const credentialNodes = new Set<string>();
    const deletedEntities = new Set<string>();

    safeTxs.forEach((tx) => {
      if (tx.blockchainOperation === "DELETE_ASSET") {
        deletedEntities.add(`AST-${tx.entityId}`);
      } else if (tx.blockchainOperation === "DELETE_IDENTITY") {
        deletedEntities.add(`ID-${tx.entityId}`);
      }
    });

    safeTxs.forEach((tx) => {
      const group = tx.entityType?.toLowerCase() || "unknown";
      if (group === "identity") {
        const nodeId = `ID-${tx.entityId}`;
        if (!deletedEntities.has(nodeId) && !identityNodes.has(nodeId)) {
          identityNodes.add(nodeId);
          nodes.push({ id: nodeId, group: "identity", label: `Identity #${tx.entityId}` });
          links.push({ source: "Root", target: nodeId });
        }
      } else if (group === "asset" || group === "digitalasset") {
        const nodeId = `AST-${tx.entityId}`;
        if (!deletedEntities.has(nodeId) && !assetNodes.has(nodeId)) {
          assetNodes.add(nodeId);
          nodes.push({ id: nodeId, group: "asset", label: `Document #${tx.entityId}` });
          links.push({ source: "Root", target: nodeId });
        }
      } else if (group === "credential") {
        const nodeId = `CRD-${tx.entityId}`;
        if (!deletedEntities.has(nodeId) && !credentialNodes.has(nodeId)) {
          credentialNodes.add(nodeId);
          nodes.push({ id: nodeId, group: "credential", label: `Credential #${tx.entityId}` });
          const ownerId = `ID-${tx.userId || tx.ownerId}`;
          if (identityNodes.has(ownerId)) {
            links.push({ source: ownerId, target: nodeId });
          } else {
            links.push({ source: "Root", target: nodeId });
          }
        }
      }
    });

    return { nodes, links };
  }, [txs]);

  useEffect(() => {
    return () => {
      if (simulationRef.current) {
        simulationRef.current.stop();
        simulationRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!svgRef.current || graphData.nodes.length === 0) return;

    const width = svgRef.current.clientWidth || 800;
    const height = 300;

    const svg = d3
      .select(svgRef.current)
      .attr("width", "100%")
      .attr("height", height)
      .attr("viewBox", `0 0 ${width} ${height}`);

    svg.selectAll("*").remove();

    const linkGroup = svg.append("g").attr("class", "links");
    const nodeGroup = svg.append("g").attr("class", "nodes");

    const nodes = graphData.nodes.map((n) => ({ ...n }));
    const links = graphData.links.map((l) => ({ ...l }));

    if (simulationRef.current) {
      simulationRef.current.stop();
    }

    const simulation = d3
      .forceSimulation(nodes)
      .force(
        "link",
        d3
          .forceLink(links)
          .id((d: any) => d.id)
          .distance(85)
      )
      .force("charge", d3.forceManyBody().strength(-220))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collide", d3.forceCollide().radius(36));

    simulationRef.current = simulation;

    const strokeColor = isDark ? "#334155" : "#CBD5E1";
    const nodeBorder = isDark ? "#0B1220" : "#FFFFFF";
    const labelColor = isDark ? "#CBD5E1" : "#334155";

    const colors: Record<string, string> = {
      root: "#3B82F6",
      identity: "#16A34A",
      asset: "#8B5CF6",
      credential: "#06B6D4",
      unknown: "#64748B",
    };

    const link = linkGroup
      .selectAll("line")
      .data(links)
      .enter()
      .append("line")
      .attr("stroke", strokeColor)
      .attr("stroke-opacity", 0.85)
      .attr("stroke-width", 1.5);

    const dragBehavior = d3
      .drag<SVGGElement, any>()
      .on("start", (event, d) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on("drag", (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on("end", (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      });

    const node = nodeGroup
      .selectAll("g.node")
      .data(nodes)
      .enter()
      .append("g")
      .attr("class", "node")
      .call(dragBehavior as any);

    node
      .append("circle")
      .attr("r", (d: any) => (d.id === "Root" ? 14 : 9))
      .attr("fill", (d: any) => colors[d.group] || colors.unknown)
      .attr("stroke", nodeBorder)
      .attr("stroke-width", 2);

    node
      .append("text")
      .attr("dx", (d: any) => (d.id === "Root" ? 18 : 13))
      .attr("dy", 4)
      .attr("fill", labelColor)
      .style("font-size", "11px")
      .style("font-weight", "500")
      .style("font-family", "inherit")
      .text((d: any) => d.label);

    simulation.on("tick", () => {
      link
        .attr("x1", (d: any) => Math.max(16, Math.min(width - 16, d.source.x)))
        .attr("y1", (d: any) => Math.max(16, Math.min(height - 16, d.source.y)))
        .attr("x2", (d: any) => Math.max(16, Math.min(width - 16, d.target.x)))
        .attr("y2", (d: any) => Math.max(16, Math.min(height - 16, d.target.y)));

      node.attr("transform", (d: any) => {
        const cx = Math.max(16, Math.min(width - 90, d.x));
        const cy = Math.max(16, Math.min(height - 16, d.y));
        return `translate(${cx},${cy})`;
      });
    });

    return () => {
      simulation.stop();
    };
  }, [graphData, isDark]);

  return (
    <SectionCard
      title="Anchored Entity Topology"
      subtitle="Interactive relationship map of active on-chain identities, credentials, and documents (drag nodes to inspect)"
      headerActions={
        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6]" />
            Registry
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
            Identity
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#06B6D4]" />
            Credential
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6]" />
            Document
          </span>
        </div>
      }
      noPadding
    >
      {graphData.nodes.length === 0 ? (
        <EmptyState
          icon={<Network className="w-5 h-5" />}
          title="No anchored topology data"
          description="Once identities, credentials, or documents are anchored on-chain, their relationship graph will appear here."
        />
      ) : (
        <div className="w-full bg-slate-50/50 dark:bg-[#0B1220]/60 overflow-hidden">
          <svg
            ref={svgRef}
            className="w-full h-[300px] cursor-grab active:cursor-grabbing block"
          />
        </div>
      )}
    </SectionCard>
  );
}
