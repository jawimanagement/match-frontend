import React, { Component } from 'react';
import Chart from 'react-apexcharts';
import ApexCharts from 'apexcharts';

interface CustomChartProps {
    options: ApexCharts.ApexOptions;
    series: ApexAxisChartSeries | ApexNonAxisChartSeries;
    type: "area" | "line" | "radialBar" | "bar" | "pie" | "donut" | "scatter" | "bubble" | "heatmap" | "candlestick" | "boxPlot" | "radar" | "polarArea" | "rangeBar" | "rangeArea" | "treemap" | undefined;
    sidebarCollapsed: boolean; // add this prop
    height: number;
    width?: number;
}

interface CustomChartState {
    key: number; // to force re-render
    width: string;
}

class CustomChart extends Component<CustomChartProps, CustomChartState> {
    constructor(props: CustomChartProps) {
        super(props);
        this.state = {
            key: 0,
            width: this.props.sidebarCollapsed ? "100%" : "100%",
        };

    }

    componentDidUpdate(prevProps: CustomChartProps) {
        if (prevProps.sidebarCollapsed !== this.props.sidebarCollapsed) {
            // Sidebar collapsed state changed, force a re-render by changing key
            setTimeout(() => {
                this.setState((state) => ({ key: state.key + 1, width: this.props.sidebarCollapsed ? "100%" : "100%" }));
            }, 400);
            this.forceUpdate();
        }
    }

    render() {
        const { options, series, type, height } = this.props;
        const { key, width } = this.state;

        return (
            <Chart
                key={key}
                options={options}
                series={series}
                type={type}
                // width="100%"
                height={height}
                width={width}
            />
        );
    }
}

export default CustomChart;
