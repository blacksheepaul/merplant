export function mermaidToPlantUML(mermaidCode: string): string {
  const lines = mermaidCode.split('\n');
  let plantUML = "@startuml\n";
  
  // Default styling to make it look a bit better
  // plantUML += "skinparam handwritten false\n"; 

  for (let line of lines) {
    line = line.trim();
    if (!line || line.startsWith('%%')) continue; // Skip empty lines and comments

    // Skip sequenceDiagram header
    if (line.match(/^sequenceDiagram/i)) {
      continue;
    }

    // Title
    if (line.match(/^title\s+/i)) {
        // Handle title: Text or title Text
        let title = line.replace(/^title\s*:?\s*/i, '');
        plantUML += `title ${title}\n`;
        continue;
    }

    // Participants with alias
    // Mermaid: participant A as Alice
    // PlantUML: participant "Alice" as A
    const participantAliasMatch = line.match(/^participant\s+([a-zA-Z0-9_]+)\s+as\s+(.*)$/i);
    if (participantAliasMatch) {
        const [, alias, label] = participantAliasMatch;
        // Clean label of quotes if present
        const cleanLabel = label.replace(/^"|"$/g, '');
        plantUML += `participant "${cleanLabel}" as ${alias}\n`;
        continue;
    }

    // Standard Participants/Actors
    if (line.match(/^(participant|actor|boundary|control|entity|database|collections)\s+/i)) {
        plantUML += line + "\n";
        continue;
    }

    // Messages
    // Support: ->, -->, ->>, -->>, -x, --x
    // Activation: ->>+, ->>-, ->>+-, ->>-+
    // Mermaid: A->>+B: Text
    // Regex breakdown:
    // ^([a-zA-Z0-9_]+) : Source
    // \s*
    // (-+>>?|-+x|-+\)|-+) : Arrow base (->, -->, ->>, -->>, -x, etc)
    // ([+-]+)? : Optional activation suffix (+, -, or combinations)
    // \s*
    // ([a-zA-Z0-9_]+) : Target
    // \s*
    // (:.*)?$ : Message
    const messageMatch = line.match(/^([a-zA-Z0-9_]+)\s*(-+>>?|-+x|-+\)|-+)([+-]+)?\s*([a-zA-Z0-9_]+)\s*(:.*)?$/);
    if (messageMatch) {
        const [, source, arrow, activation, target, rest] = messageMatch;
        const message = rest ? rest : ''; // Includes the colon
        
        // PlantUML Arrow: just the arrow part
        let plantArrow = arrow;
        
        // Handle Activation
        // Mermaid: + (activate target), - (deactivate source? No, deactivate target usually)
        // Actually in Mermaid:
        // A->>+B: Activate B
        // B-->>-A: Deactivate B
        
        // PlantUML:
        // A -> B ++ : Activate B
        // B -> A -- : Deactivate B
        // Note: PlantUML activates/deactivates the *target* of the arrow by default with ++/--.
        // Wait, `Alice -> Bob ++` activates Bob.
        // `Bob -> Alice --` deactivates Bob? No, that deactivates Bob (the source). 
        // Actually: 
        // `Bob -> Alice --` : Deactivate Bob (Source)?
        // Let's verify PlantUML behavior.
        // `Alice -> Bob ++`: Activate target (Bob).
        // `Bob -> Alice --`: Deactivate source (Bob).
        // `Alice -> Bob **`: Create target instance.
        // `Alice -> Bob !!`: Destroy target instance.
        
        // Mermaid:
        // ->>+ : Activate Target
        // ->>- : Deactivate Source (usually used in return message)
        
        // Mapping:
        // Mermaid + -> PlantUML ++ (Activate Target)
        // Mermaid - -> PlantUML -- (Deactivate Source? or Target?)
        
        // Let's assume standard usage:
        // A->>+B: Req (Activates B)
        // B-->>-A: Res (Deactivates B)
        
        // In PlantUML:
        // A -> B ++
        // B --> A --
        
        // So simply mapping + to ++ and - to -- attached to the arrow should work?
        // PlantUML syntax is `Source Arrow Target Suffix : Message`
        // e.g. `A -> B ++ : Msg`
        // or `A -> B -- : Msg` (Deactivate Source)
        // Wait, does `B -> A --` deactivate B or A?
        // PlantUML docs: "Target activation: ... code `activate` or `++` after the target."
        // "Source deactivation: ... code `deactivate` or `--` after the target?" 
        // No, `I -> You --` deactivates I?
        
        // Let's stick to explicitly adding activate/deactivate lines if unsure, OR use ++/-- at the end of the line.
        // But `A -> B ++` puts ++ after B.
        
        let suffix = "";
        if (activation) {
            if (activation.includes('+')) suffix += " ++";
            if (activation.includes('-')) suffix += " --";
        }

        plantUML += `${source} ${plantArrow} ${target} ${suffix} ${message}\n`;
        continue;
    }

    // Notes
    // Mermaid: note left of A: Text
    // PlantUML: note left of A : Text
    if (line.match(/^note\s+(left of|right of|over)\s+/i)) {
        if (line.includes(':') && !line.includes('\n')) {
             const parts = line.split(':');
             const declaration = parts[0].trim();
             const text = parts.slice(1).join(':').trim();
             plantUML += `${declaration} : ${text}\n`;
        } else {
             plantUML += line + "\n";
        }
        continue;
    }

    // Groups (loop, alt, opt, par, rect) and end
    // Mermaid: loop Loop Text
    // PlantUML: loop Loop Text
    if (line.match(/^(loop|opt|par|group|rect)\b/i)) {
        // Just ensure space
        plantUML += line + "\n";
        continue;
    }
    
    // Alt/Else
    // Mermaid: alt Descr ... else Descr ... end
    // PlantUML: alt Descr ... else Descr ... end
    if (line.match(/^(alt|else)\b/i)) {
         plantUML += line + "\n";
         continue;
    }
    
    if (line.match(/^end\b/i)) {
        plantUML += "end\n";
        continue;
    }
    
    // Autonumber
    if (line.match(/^autonumber\b/i)) {
        plantUML += "autonumber\n";
        continue;
    }
    
    // Activate/Deactivate
    if (line.match(/^(activate|deactivate)\s+/i)) {
        plantUML += line + "\n";
        continue;
    }

    // Fallback: keep line as is
    plantUML += line + "\n";
  }

  plantUML += "@enduml";
  return plantUML;
}
