import { isSaturday, isSunday } from 'date-fns';

export type ShiftParameter = {
    dimanche_ferie: string;
    samedi: string;
    semaine: string;
    bgcolor: string;
};

export type ShiftDefinition = {
    elem: string; // "REGULATION", "GOLFS", etc.
    name: string; // "R1", "G1"
    parameter: ShiftParameter;
};

export type ShiftGroup = {
    elem: string; // Category Name
    properties: {
        stack: ShiftDefinition[];
    };
};

export const HEADER_CONFIG: ShiftGroup[] = [
    {
        "elem": "REGULATION",
        "properties": {
            "stack": [
                {
                    "elem": "REGULATION",
                    "name": "R1",
                    "parameter": {
                        "dimanche_ferie": "08h-14h",
                        "samedi": "08h-12h",
                        "semaine": "08h-14h",
                        "bgcolor": "rgb(239, 158, 66)"
                    }
                },
                {
                    "elem": "REGULATION",
                    "name": "R2",
                    "parameter": {
                        "dimanche_ferie": "14h-20h",
                        "samedi": "12h-20h",
                        "semaine": "14h-20h",
                        "bgcolor": "rgb(242, 159, 6)"
                    }
                }
            ]
        }
    },
    {
        "elem": "GOLFS",
        "properties": {
            "stack": [
                {
                    "elem": "GOLFS",
                    "name": "G1",
                    "parameter": {
                        "dimanche_ferie": "20h-07h",
                        "samedi": "20h-07h",
                        "semaine": "20h-07h",
                        "bgcolor": "rgb(244, 4, 93)"
                    }
                },
                {
                    "elem": "GOLFS",
                    "name": "G2",
                    "parameter": {
                        "dimanche_ferie": "07h-16h",
                        "samedi": "07h-16h",
                        "semaine": "07h-16h",
                        "bgcolor": "rgb(245, 247, 4)"
                    }
                },
                {
                    "elem": "GOLFS",
                    "name": "G3",
                    "parameter": {
                        "dimanche_ferie": "20h-07h",
                        "samedi": "20h-07h",
                        "semaine": "20h-07h",
                        "bgcolor": "rgb(244, 6, 52)"
                    }
                },
                {
                    "elem": "GOLFS",
                    "name": "G4",
                    "parameter": {
                        "dimanche_ferie": "07h-15h",
                        "samedi": "07h-15h",
                        "semaine": "07h-15h",
                        "bgcolor": "rgb(253, 254, 7)"
                    }
                },
                {
                    "elem": "GOLFS",
                    "name": "G5",
                    "parameter": {
                        "dimanche_ferie": "08h30-16h30",
                        "samedi": "08h30-16h30",
                        "semaine": "08h30-16h30",
                        "bgcolor": "rgb(253, 254, 7)"
                    }
                },
                {
                    "elem": "GOLFS",
                    "name": "G6",
                    "parameter": {
                        "dimanche_ferie": "21h-05h",
                        "samedi": "21h-05h",
                        "semaine": "21h-05h",
                        "bgcolor": "rgb(247, 7, 7)"
                    }
                },
                {
                    "elem": "GOLFS",
                    "name": "G7",
                    "parameter": {
                        "dimanche_ferie": "19h-03h",
                        "samedi": "19h-03h",
                        "semaine": "19h-03h",
                        "bgcolor": "rgb(244, 9, 9)"
                    }
                },
                {
                    "elem": "GOLFS",
                    "name": "G8",
                    "parameter": {
                        "dimanche_ferie": "17h-01h",
                        "samedi": "17h-01h",
                        "semaine": "17h-01h",
                        "bgcolor": "rgb(0, 212, 255)"
                    }
                },
                {
                    "elem": "GOLFS",
                    "name": "G9",
                    "parameter": {
                        "dimanche_ferie": "16h-24h",
                        "samedi": "16h-24h",
                        "semaine": "16h-24h",
                        "bgcolor": "rgb(0, 212, 255)"
                    }
                },
                {
                    "elem": "GOLFS",
                    "name": "G10",
                    "parameter": {
                        "dimanche_ferie": "15h-23h",
                        "samedi": "15h-23h",
                        "semaine": "15h-23h",
                        "bgcolor": "rgb(0, 212, 255)"
                    }
                },
                {
                    "elem": "GOLFS",
                    "name": "G11",
                    "parameter": {
                        "dimanche_ferie": "14h-22h",
                        "samedi": "14h-22h",
                        "semaine": "14h-22h",
                        "bgcolor": "rgb(19, 215, 239)"
                    }
                },
                {
                    "elem": "GOLFS",
                    "name": "G12",
                    "parameter": {
                        "dimanche_ferie": "14h-20h",
                        "samedi": "12h-20h",
                        "semaine": "12h-20h",
                        "bgcolor": "rgb(247, 249, 10)"
                    }
                },
                {
                    "elem": "GOLFS",
                    "name": "G13",
                    "parameter": {
                        "dimanche_ferie": "10h-19h",
                        "samedi": "10h-19h",
                        "semaine": "10h-18h",
                        "bgcolor": "rgb(247, 249, 10)"
                    }
                }
            ]
        }
    },
    {
        "elem": "DRANCY",
        "properties": {
            "stack": [
                {
                    "elem": "DRANCY",
                    "name": "URM C1 - C2",
                    "parameter": {
                        "dimanche_ferie": "",
                        "samedi": "10h-20h",
                        "semaine": "10h-20h",
                        "bgcolor": "rgb(178, 167, 167)"
                    }
                }
            ]
        }
    },
    {
        "elem": "MMG DRANCY",
        "properties": {
            "stack": [
                {
                    "elem": "MMG DRANCY",
                    "name": "MMG Drancy 1",
                    "parameter": {
                        "dimanche_ferie": "08h-14h",
                        "samedi": "",
                        "semaine": "",
                        "bgcolor": "rgb(19, 244, 19)"
                    }
                },
                {
                    "elem": "MMG DRANCY",
                    "name": "MMG Drancy 2",
                    "parameter": {
                        "dimanche_ferie": "14h-20h",
                        "samedi": "14h-20h",
                        "semaine": "",
                        "bgcolor": "rgb(22, 239, 22)"
                    }
                },
                {
                    "elem": "MMG DRANCY",
                    "name": "MMG Drancy 3",
                    "parameter": {
                        "dimanche_ferie": "20h-24h",
                        "samedi": "20h-24h",
                        "semaine": "20h-24h",
                        "bgcolor": "rgb(26, 234, 26)"
                    }
                }
            ]
        }
    },
    {
        "elem": "EPINAY",
        "properties": {
            "stack": [
                {
                    "elem": "EPINAY",
                    "name": "E URM C1 - C2",
                    "parameter": {
                        "dimanche_ferie": "10h-20h",
                        "samedi": "10h-20h",
                        "semaine": "10h-20h",
                        "bgcolor": "rgb(178, 167, 167)"
                    }
                },
                {
                    "elem": "EPINAY",
                    "name": "E URM C3",
                    "parameter": {
                        "dimanche_ferie": "20h-24h",
                        "samedi": "20h-24h",
                        "semaine": "20h-24h",
                        "bgcolor": "rgb(181, 167, 167)"
                    }
                }
            ]
        }
    }
];

export function getShiftTime(shift: ShiftDefinition, date: Date): string {
    if (isSunday(date)) return shift.parameter.dimanche_ferie || '-';
    if (isSaturday(date)) return shift.parameter.samedi || '-';
    return shift.parameter.semaine || '-';
}
