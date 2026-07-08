import { Link } from "react-router-dom";
import styled from "styled-components";

// Componentes visuais reutilizáveis (styled-components).

export const Screen = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 24px;
`;

export const Title = styled.h1`
  margin: 0;
  font-size: 40px;
  color: ${(p) => p.theme.colors.primary};
`;

export const Subtitle = styled.p`
  margin: 0;
  color: ${(p) => p.theme.colors.muted};
`;

export const Panel = styled.div`
  background: ${(p) => p.theme.colors.panel};
  border-radius: ${(p) => p.theme.radius};
  padding: 20px 24px;
  min-width: 320px;
`;

// Um botão que também navega (usa o <Link> do router por baixo).
export const ButtonLink = styled(Link)`
  display: inline-block;
  background: ${(p) => p.theme.colors.primary};
  color: #fff;
  padding: 12px 20px;
  border-radius: ${(p) => p.theme.radius};
  font-weight: 600;
  transition: transform 0.08s ease;

  &:hover {
    transform: translateY(-2px);
  }
`;
